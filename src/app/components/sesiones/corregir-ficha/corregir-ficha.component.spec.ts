import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Auth } from '@angular/fire/auth';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { AlineamientoService } from 'src/app/services/alineamiento.service';
import { DeidadService } from 'src/app/services/deidad.service';
import { MonstruoService } from 'src/app/services/monstruo.service';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { PersonajeService } from 'src/app/services/personaje.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { UserSettingsService } from 'src/app/services/user-settings.service';
import { HuecoDeSelectores } from 'src/app/components/sesiones/hueco-selectores';
import { CorregirFichaComponent } from './corregir-ficha.component';

describe('CorregirFichaComponent (la corrección de la ficha, fase 6)', () => {
    let fixture: ComponentFixture<CorregirFichaComponent>;
    let sesiones: jasmine.SpyObj<SesionesService>;
    let motor: jasmine.SpyObj<MotorDesdeFichaService>;

    /** Un monstruo con una fila de montura de prueba (la lista de la que se elige al añadirla). */
    const MONSTRUOS_MONTURA = [{ Id: 40, Nombre: 'Caballo', Niveles_clase: [{ Mascota: 'montura', Nivel: 5, Plantilla: { Id: 0, Nombre: '' } }] }];
    const sesion = (numero: number, estado = 'abierta') => ({ numero, estado, version: `v${numero}`, eventos: [] });

    async function crear(historial: Record<string, unknown>, entrada: Record<string, unknown> = {}, pj: Record<string, unknown> = {},
        entradas: Record<string, unknown> = {}): Promise<CorregirFichaComponent> {
        sesiones = jasmine.createSpyObj<SesionesService>('SesionesService', ['historial', 'sesion', 'corregirFicha']);
        sesiones.historial.and.resolveTo({ idPersonaje: 5, puedeApuntar: true, veNotas: true, rolActor: 'jugador', sesiones: [sesion(0)], experiencia: null, ...historial } as any);
        sesiones.sesion.and.resolveTo({
            sesion: sesion(0), ficha: {},
            entrada: { personaje: { nombre: 'Brunilda', puntosGolpe: 12, campana: { id: 2 } }, colecciones: {}, niveles: [], ...entrada },
        } as any);
        motor = jasmine.createSpyObj<MotorDesdeFichaService>('MotorDesdeFichaService', ['cargarSesionDeJuego', 'cargarSesion', 'hidratar', 'primero', 'cuerpoDelMotor', 'limiteDeSusMascotas']);
        motor.limiteDeSusMascotas.and.resolveTo(null);
        // El tramo común de la carga, el de verdad, con el historial de `sesiones` y la sesión de `cargarSesion` (abajo).
        motor.cargarSesionDeJuego.and.callFake((...args) =>
            MotorDesdeFichaService.prototype.cargarSesionDeJuego.apply(
                Object.assign(Object.create(MotorDesdeFichaService.prototype), { sesionesSvc: sesiones, cargarSesion: motor.cargarSesion }), args));
        motor.primero.and.callFake(async (origen: any) => {
            let valor: any = null;
            (await origen).subscribe((v: any) => valor = v);
            return valor;
        });
        motor.cuerpoDelMotor.and.returnValue({ personaje: {}, colecciones: {} } as any);
        // La sesión, de `SesionesService` como la lee el motor (`cargarSesion`).
        motor.cargarSesion.and.callFake(async (_motor, idPersonaje, numero) => {
            const { sesion, entrada } = await sesiones.sesion(idPersonaje, numero);
            return { sesion, entrada: entrada!, pj: { Nombre: 'Brunilda', Nivel_personaje: 1, ...pj } as any };
        });
        motor.hidratar.and.resolveTo();
        await TestBed.configureTestingModule({
            imports: [CorregirFichaComponent, NoopAnimationsModule],
            providers: [
                { provide: Auth, useValue: { currentUser: { uid: 'cuenta-a' } } },
                { provide: SesionesService, useValue: sesiones },
                { provide: PersonajeService, useValue: {} },
                { provide: UserSettingsService, useValue: {} },
                { provide: SubidaNivelPuertaService, useValue: new SubidaNivelPuertaService() },
                { provide: MotorDesdeFichaService, useValue: motor },
                { provide: AlineamientoService, useValue: { getAlineamientosBasicosCatalogo: () => of([
                    { Id: 0, Nombre: 'No aplica' }, { Id: 1, Nombre: 'Legal bueno' }, { Id: 4, Nombre: 'Neutral bueno' }, { Id: 8, Nombre: 'Caótico neutral' }]) } },
                { provide: DeidadService, useValue: { getDeidades: () => of([]) } },
                { provide: MonstruoService, useValue: { getMonstruosMascota: () => of(MONSTRUOS_MONTURA) } },
            ],
        }).compileComponents();
        fixture = TestBed.createComponent(CorregirFichaComponent);
        fixture.componentRef.setInput('idPersonaje', 5);
        Object.entries(entradas).forEach(([nombre, valor]) => fixture.componentRef.setInput(nombre, valor));
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        return fixture.componentInstance;
    }

    it('sin una sesión abierta no corrige: dice que hay que abrirla o reabrir la última', async () => {
        const componente = await crear({ sesiones: [sesion(0, 'cerrada'), sesion(1, 'cerrada')] });
        expect(componente.error).toContain('hace falta una sesión abierta');
        expect(sesiones.sesion).not.toHaveBeenCalled();
    });

    it('quien ve la ficha sin poder apuntar no corrige', async () => {
        expect((await crear({ puedeApuntar: false })).error).toContain('Solo su dueño o el máster');
    });

    it('en la sesión 0 abierta sí: hidrata el motor y, sin nada corregido, no deja guardar', async () => {
        const componente = await crear({});
        expect(componente.error).toBe('');
        expect(motor.hidratar).toHaveBeenCalled();
        expect(componente.cambios).toEqual([]);
        expect(componente.puedeGuardar).toBeFalse();
        expect(fixture.nativeElement.textContent).toContain('la sesión de creación');
    });

    it('las puntuaciones, la edad y las tiradas de PG: un jugador de una campaña no las corrige; el máster, o el dueño sin campaña, sí', async () => {
        expect((await crear({})).puedeLoDelMaster).toBeFalse();
        expect(fixture.nativeElement.textContent).toContain('solo las corrige el máster');
        TestBed.resetTestingModule();
        expect((await crear({ rolActor: 'master' })).puedeLoDelMaster).toBeTrue();
        TestBed.resetTestingModule();
        expect((await crear({}, { personaje: { nombre: 'Brunilda', puntosGolpe: 12 } })).puedeLoDelMaster).toBeTrue();
    });

    it('el alineamiento: sale en «Lo que cambia» y el catálogo no ofrece «No aplica»', async () => {
        const componente = await crear({}, { personaje: { nombre: 'Brunilda', puntosGolpe: 12, campana: { id: 2 }, idAlineamiento: 1 } });
        expect(componente.alineamientos.map((a) => a.Id)).toEqual([1, 4, 8]);
        componente.idAlineamiento = 4;
        componente.cambiarAlineamiento();
        expect(componente.cambios).toContain('Alineamiento Legal bueno → Neutral bueno');
        expect(componente.puedeGuardar).toBeTrue();
    });

    it('los dominios de su raza: con otro alineamiento que deja fuera uno, se queda con los que valen y los vuelve a pedir (tanda 8p, E1)', async () => {
        const lanzamiento = { listasAElegir: {
            cantidad: 2, deLaDeidad: false, elegidas: [1, 3], faltan: 0,
            candidatas: [{ id: 1, nombre: 'Bien', deLaDeidad: false }, { id: 3, nombre: 'Ley', deLaDeidad: false }, { id: 4, nombre: 'Saber', deLaDeidad: false }],
        } };
        const componente = await crear({}, { personaje: { nombre: 'Brunilda', puntosGolpe: 12, idAlineamiento: 1 } }, { LanzamientoRacial: lanzamiento });
        expect(componente.dominiosRaciales.map((d) => d.nombre)).toEqual(['Bien', 'Ley']);
        // Neutral bueno: su raza, con su nuevo alineamiento, ya no ofrece Ley (MJ, pág. 32).
        spyOn(componente.svc, 'dominiosRacialesAElegir').and.returnValue({ cantidad: 2, candidatas: [{ id: 1, nombre: 'Bien' }, { id: 4, nombre: 'Saber' }] });
        const abrir = spyOn((componente as any).selectores, 'abrir').and.resolveTo([4, 1]);
        componente.idAlineamiento = 4;
        componente.cambiarAlineamiento();
        expect(abrir).toHaveBeenCalled();
        await fixture.whenStable();
        expect(componente.dominiosRacialesNuevos).toEqual([1, 4]);
        expect(componente.dominiosRaciales.map((d) => d.nombre)).toEqual(['Bien', 'Saber']);
        expect(componente.dominiosRacialesQueFaltan).toBe(0);
    });

    it('los conjuros diarios adicionales: elige el que falta, sin perder el que tenía aunque ya no lance ese nivel', async () => {
        const hueco = (nivelClaseAplicado: number, destino: { idClase: number; nivelConjuro: number; } | null) =>
            ({ idClaseAplicada: 90, nombreClase: 'Discípulo del dragón', nivelClaseAplicado, destino });
        spyOn(NuevoPersonajeService.prototype, 'huecosDeConjurosAdicionales').and.callFake(() => [hueco(1, { idClase: 8, nivelConjuro: 3 }), hueco(2, null)]);
        spyOn(NuevoPersonajeService.prototype, 'destinosDeConjuroAdicional').and.returnValue([1, 2].map((nivelConjuro) => ({ idClase: 8, nombreClase: 'Hechicero', nivelConjuro })));
        spyOn(NuevoPersonajeService.prototype, 'claseDelCatalogo').and.returnValue({ Id: 8, Nombre: 'Hechicero' } as any);
        const componente = await crear({});
        await fixture.whenStable();
        fixture.detectChanges();
        const campos = Array.from(fixture.nativeElement.querySelectorAll('.correccion__campo') as NodeListOf<HTMLElement>);
        const listas = campos.filter((c) => c.textContent?.includes('Discípulo del dragón')).map((c) => c.querySelector('select')!);
        expect(listas.map((l) => Array.from(l.options).map((o) => o.text))).toEqual([
            ['Hechicero, nivel 3', 'Hechicero, nivel 1', 'Hechicero, nivel 2'], ['Sin elegir', 'Hechicero, nivel 1', 'Hechicero, nivel 2']]);
        expect(componente.puedeGuardar).toBeFalse();
        componente.elegirConjuroAdicional(componente.conjurosAdicionales[1], '8|2');
        expect(componente.cambios).toContain('Conjuro adicional de Discípulo del dragón 2: Hechicero, nivel 2');
        expect(componente.puedeGuardar).toBeTrue();
    });

    describe('«Elegir dominios» desde la ficha (tanda 8p, B1): abre en «Dominios de su raza», con el foco y el selector abierto', () => {
        const sinElegir = { listasAElegir: {
            cantidad: 2, deLaDeidad: false, elegidas: [], faltan: 2,
            candidatas: [{ id: 1, nombre: 'Bien', deLaDeidad: false }, { id: 4, nombre: 'Saber', deLaDeidad: false }],
        } };
        const pausa = () => new Promise((resolver) => setTimeout(resolver, 5));

        it('con el destino pedido antes de cargar, al terminar la carga', async () => {
            const abrir = spyOn(HuecoDeSelectores.prototype, 'abrir').and.resolveTo([1, 4] as any);
            const componente = await crear({}, {}, { LanzamientoRacial: sinElegir }, { destino: { donde: 'dominiosRaciales', vez: 1 } });
            await pausa();
            fixture.detectChanges();

            expect(abrir).toHaveBeenCalledTimes(1);
            expect((abrir.calls.mostRecent().args[1] as any).cantidadObjetivo).toBe(2);
            const tarjeta = fixture.nativeElement.querySelector('#corregir-dominios-raciales')!.closest('section') as HTMLElement;
            expect(document.activeElement).toBe(tarjeta);
            expect(componente.dominiosRacialesNuevos).toEqual([1, 4]);
            expect(componente.cambios.length).toBeGreaterThan(0);
        });

        it('con la pestaña ya abierta, cada vez que se pide; sin dominios por elegir, no abre nada', async () => {
            const abrir = spyOn(HuecoDeSelectores.prototype, 'abrir').and.resolveTo(null as any);
            await crear({}, {}, { LanzamientoRacial: sinElegir });
            expect(abrir).not.toHaveBeenCalled();
            fixture.componentRef.setInput('destino', { donde: 'dominiosRaciales', vez: 2 });
            await pausa();
            expect(abrir).toHaveBeenCalledTimes(1);

            TestBed.resetTestingModule();
            abrir.calls.reset();
            await crear({}, {}, {}, { destino: { donde: 'dominiosRaciales', vez: 1 } });
            await pausa();
            expect(abrir).not.toHaveBeenCalled();
        });
    });

    it('la altura fuera del rango de su raza: hay que mantenerla (homebrew) o volver a la de antes para guardar', async () => {
        const componente = await crear({}, { personaje: { nombre: 'Brunilda', puntosGolpe: 12, campana: { id: 2 }, altura: 1.3 } });
        (componente.svc as any).razaSeleccionada = { Altura_rango_inf: 1.2, Altura_rango_sup: 1.4 };
        componente.altura = 2.1;
        componente.cambiarMedidas();
        expect(componente.reglas.map((r) => r.clave)).toEqual(['altura']);
        expect(componente.puedeGuardar).toBeFalse();
        componente.mantener(componente.reglas[0]);
        expect(componente.puedeGuardar).toBeTrue();
        componente.deshacerRegla(componente.reglas[0]);
        expect(componente.altura).toBe(1.3);
        expect(componente.reglas).toEqual([]);
    });

    it('las tiradas de PG de cada nivel (el máster): la del primer nivel tomado al máximo no se corrige', async () => {
        const componente = await crear({ rolActor: 'master' }, {
            personaje: { nombre: 'Brunilda', puntosGolpe: 16, campana: { id: 2 } },
            caracteristicas: { constitucion: { valor: 10, perdido: false } },
            niveles: [{ idClase: 7, nivelClase: 1, pg: { tirada: null, maximo: true } }, { idClase: 7, nivelClase: 2, pg: { tirada: 4, maximo: false } }],
        });
        componente.svc.setCatalogoClases([{ Id: 7, Nombre: 'Guerrero', Tipo_dado: { Id: 4, Nombre: 'd10' }, Desglose_niveles: [] } as any]);
        await componente.empezarDeNuevo();
        expect(componente.tiradas.map((t) => [t.indice, t.maximo, t.antes])).toEqual([[0, true, null], [1, false, 4]]);
        componente.cambiarTirada(componente.tiradas[1], 9);
        expect(componente.pg?.total).toBe(21);
        expect(componente.cambios).toContain('Tirada de PG de nivel 2 (guerrero 2): 4 → 9');
        componente.cambiarTirada(componente.tiradas[0], 3);
        expect(componente.tiradas[0].tirada).toBeNull();
    });

    it('las tiradas de un vampiro se corrigen con el d12 de su plantilla, no con el d10 de su clase (como en la subida)', async () => {
        const componente = await crear({ rolActor: 'master' }, {
            personaje: { nombre: 'Brunilda', puntosGolpe: 16, campana: { id: 2 } },
            caracteristicas: { constitucion: { valor: 10, perdido: false } },
            niveles: [{ idClase: 7, nivelClase: 1, pg: { tirada: null, maximo: true } }, { idClase: 7, nivelClase: 2, pg: { tirada: 4, maximo: false } }],
        });
        componente.svc.setCatalogoClases([{ Id: 7, Nombre: 'Guerrero', Tipo_dado: { Id: 4, Nombre: 'd10' }, Desglose_niveles: [] } as any]);
        componente.svc.EstadoFlujo.plantillas.seleccionadas = [{ Id: 8, Nombre: 'Vampiro', Actualiza_dg: true, Tipo_dado: { Id_tipo_dado: 5, Nombre: 'd12' } } as any];
        await componente.empezarDeNuevo();
        expect(componente.tiradas.map((t) => t.caras)).toEqual([12, 12]);
        componente.cambiarTirada(componente.tiradas[1], 11);
        expect(componente.tiradas[1].tirada).toBe(11);
        expect(componente.cambios).toContain('Tirada de PG de nivel 2 (guerrero 2): 4 → 11');
    });

    describe('la política de la campaña (bugs.md de sesiones, 2026-11-13: la misma regla que la API, antes de guardar)', () => {
        const sinHomebrew = { permitirHomebrewGeneral: false, maxFuentesHomebrewGeneralesPorPersonaje: null, permitirIgnorarRestriccionesAlineamiento: false };
        const rota = { idDote: 3, idExtra: 0, origen: 'Nivel 1', nombre: 'Soltura con un arma', razones: ['Requiere ataque base +1'], nivel: 1 };

        it('sin homebrew en la campaña, una dote que deja de cumplirse solo se quita', async () => {
            const componente = await crear({}, {}, { PoliticaCompra: sinHomebrew });
            spyOn(componente.svc, 'dotesSinSusPrerrequisitos').and.returnValue([rota] as any);
            componente.cambiarMedidas();
            expect(componente.rotas[0].puedeMantener).toBeFalse();
            componente.mantener(componente.rotas[0]);
            expect(componente.rotas[0].mantenida).toBeFalse();
            fixture.detectChanges();
            expect(fixture.nativeElement.textContent).toContain('la campaña no admite homebrew: solo se puede quitar');
        });

        it('una dote marcada sin sus prerrequisitos (perdidos en juego) no se decide otra vez; si lo corregido se los devuelve, vuelve a valer (B19 (4))', async () => {
            const marcada = { idDote: 3, idExtra: 0, origen: 'Nivel 1', sinPrerrequisitos: true };
            const componente = await crear({}, { colecciones: { dotes: [marcada] } }, { PoliticaCompra: sinHomebrew });
            componente.dotes = [{ idDote: 3, idExtra: 0, origen: 'Nivel 1', nombre: 'Soltura con un arma', extra: '', quitada: false, indiceNivel: 0, sustituta: null }] as any;
            const espia = spyOn(componente.svc, 'dotesSinSusPrerrequisitos').and.returnValue([rota] as any);
            componente.cambiarMedidas();
            // Sigue sin ellos: se queda marcada, sin preguntar si se quita o se mantiene como homebrew.
            expect(componente.rotas).toEqual([]);
            expect(componente.vuelvenAValer).toEqual([]);
            // Lo corregido se los devuelve: se guarda sin la marca y el resumen lo dice.
            espia.and.returnValue([]);
            componente.cambiarMedidas();
            expect(componente.vuelvenAValer.map((d) => d.nombre)).toEqual(['Soltura con un arma']);
            expect(componente.cambios).toContain('Vuelve a poder usar Soltura con un arma: ya cumple sus prerrequisitos');
        });

        it('el máster se salta la política, con su aviso', async () => {
            const componente = await crear({ rolActor: 'master' }, {}, { PoliticaCompra: sinHomebrew });
            spyOn(componente.svc, 'dotesSinSusPrerrequisitos').and.returnValue([rota] as any);
            componente.cambiarMedidas();
            expect(componente.rotas[0].puedeMantener).toBeTrue();
            expect(componente.avisoDelMaster).toContain('Como máster');
        });

        it('el alineamiento de su raza: con una regla «siempre», se mantiene como homebrew solo si la campaña deja saltarse el alineamiento', async () => {
            const enano = { Nombre: 'Enano', Alineamiento: {
                Basico: { Id_basico: 0, Nombre: 'No aplica' }, Ley: { Nombre: 'Siempre legal', Valor: 1, Prohibe: false, Id_prioridad: 3 },
                Moral: { Nombre: 'No aplica', Valor: null }, Prioridad: { Id_prioridad: 3, Nombre: 'Siempre' } } };
            const entrada = { personaje: { nombre: 'Brunilda', puntosGolpe: 12, campana: { id: 2 }, idAlineamiento: 1, idRaza: 3 } };
            let componente = await crear({}, entrada, { PoliticaCompra: sinHomebrew });
            (componente.svc as any).razaSeleccionada = enano;
            componente.idAlineamiento = 8;
            componente.cambiarAlineamiento();
            expect(componente.reglas.map((r) => [r.clave, r.puedeMantener, r.motivoNoMantener])).toEqual([
                ['raza', false, 'la campaña no deja saltarse las restricciones de alineamiento']]);
            expect(componente.puedeGuardar).toBeFalse();
            TestBed.resetTestingModule();
            componente = await crear({}, entrada, { PoliticaCompra: { ...sinHomebrew, permitirIgnorarRestriccionesAlineamiento: true } });
            (componente.svc as any).razaSeleccionada = enano;
            componente.idAlineamiento = 8;
            componente.cambiarAlineamiento();
            componente.mantener(componente.reglas[0]);
            expect(componente.puedeGuardar).toBeTrue();
            const decisiones = (componente as any).decisionesRecalculadas();
            expect(decisiones.tipos).toContain('alineamiento_raza');
            expect(decisiones.decisiones).toContain({ tipo: 'alineamiento_raza', idElemento: 3 });
        });

        it('una ex clase (ya no admitía su alineamiento) sigue ex: no se ofrece mantenerla, solo se avisa', async () => {
            const componente = await crear({ rolActor: 'master' }, {
                personaje: { nombre: 'Brunilda', puntosGolpe: 12, campana: { id: 2 }, idAlineamiento: 4 },
                colecciones: { clases: [{ idClase: 11, nivel: 2 }] },
            });
            componente.svc.setCatalogoClases([{ Id: 11, Nombre: 'Paladín', Tipo_dado: { Id: 4, Nombre: 'd10' }, Desglose_niveles: [],
                Alineamiento: { Basico: { Id_basico: 1, Nombre: 'Legal bueno' }, Ley: {}, Moral: {}, Prioridad: { Id_prioridad: 3 } } } as any]);
            componente.idAlineamiento = 8;
            componente.cambiarAlineamiento();
            expect(componente.reglas).toEqual([]);
            expect(componente.avisos).toEqual(['Ex paladín: sigue sin poder subir de nivel en esta clase, y una corrección no le devuelve lo que perdió.']);
        });
    });

    describe('el homebrew «hasta N fuentes» y la deidad (bugs.md de sesiones: la misma regla que la API, `limite_fuentes_homebrew`)', () => {
        const limitado = { permitirHomebrewGeneral: true, maxFuentesHomebrewGeneralesPorPersonaje: 1, permitirIgnorarRestriccionesAlineamiento: true };
        const deidades = [
            { Id: 9, Nombre: 'Heironeous', Oficial: true },
            { Id: 50, Nombre: 'La de la casa', Oficial: false, Manual: { Id: 70, Nombre: 'Manual de la casa' } },
            { Id: 51, Nombre: 'La del vecino', Oficial: false, Manual: { Id: 71, Nombre: 'Manual del vecino' } },
        ];

        it('una ficha homebrew con su única fuente ya usada: solo se ofrecen las deidades de esa fuente', async () => {
            const componente = await crear({}, { personaje: { nombre: 'Brunilda', puntosGolpe: 12, campana: { id: 2 }, idAlineamiento: 1, deidad: 50 } },
                { PoliticaCompra: limitado, Oficial: false });
            componente.deidades = deidades as any;
            (componente as any).fuentesDeAntes = (componente as any).fuentesHomebrewDeLaFicha();
            expect(componente.deidadesElegibles.map((d) => d.Nombre)).toEqual(['Heironeous', 'La de la casa']);
            // Sin límite, también la del otro manual.
            fixture.componentInstance.pj = { ...componente.pj!, PoliticaCompra: { ...limitado, maxFuentesHomebrewGeneralesPorPersonaje: null } } as any;
            expect(componente.deidadesElegibles.map((d) => d.Nombre)).toEqual(['Heironeous', 'La de la casa', 'La del vecino']);
        });

        it('corregir el alineamiento o la deidad quita una decisión vieja de `alineamiento_deidad` (la regla es de la clase)', async () => {
            const componente = await crear({}, { personaje: { nombre: 'Brunilda', puntosGolpe: 12, campana: { id: 2 }, idAlineamiento: 1, deidad: 9 } });
            componente.idAlineamiento = 4;
            componente.cambiarAlineamiento();
            expect((componente as any).decisionesRecalculadas().tipos).toEqual(jasmine.arrayContaining(['alineamiento_clase', 'alineamiento_deidad']));
        });

        it('una clase que cayó en juego (`Necesita_expiacion`) no se ofrece mantener: corregir no se la devuelve', async () => {
            const componente = await crear({ rolActor: 'master' }, {
                personaje: { nombre: 'Brunilda', puntosGolpe: 12, campana: { id: 2 }, idAlineamiento: 1 },
                colecciones: { clases: [{ idClase: 11, nivel: 2 }] },
            }, { desgloseClases: [{ Id: 11, Nombre: 'Paladín', Nivel: 2, Ex: { Nombre: 'Ex paladín', Motivos: [], Pierde_magia: true,
                Requiere_expiacion: true, Necesita_expiacion: true } }] });
            componente.svc.setCatalogoClases([{ Id: 11, Nombre: 'Paladín', Tipo_dado: { Id: 4, Nombre: 'd10' }, Desglose_niveles: [],
                Alineamiento: { Basico: { Id_basico: 1, Nombre: 'Legal bueno' }, Ley: {}, Moral: {}, Prioridad: { Id_prioridad: 3 } } } as any]);
            componente.idAlineamiento = 8;
            componente.cambiarAlineamiento();
            expect(componente.reglas).toEqual([]);
            expect(componente.avisos).toContain('Ex paladín: cayó y solo la recupera una expiación; corregir su alineamiento o su deidad no se la devuelve.');
        });
    });

    it('la deidad tutelar de sus clases: no ofrece otra deidad ni «Sin deidad», y lo dice', async () => {
        const componente = await crear({}, {
            personaje: { nombre: 'Brunilda', puntosGolpe: 12, campana: { id: 2 }, idAlineamiento: 1, deidad: 9 },
            colecciones: { clases: [{ idClase: 188, nivel: 1 }] },
        });
        componente.deidades = [{ Id: 9, Nombre: 'Heironeous', Oficial: true }, { Id: 18, Nombre: 'Pelor', Oficial: true }] as any;
        componente.svc.setCatalogoClases([{ Id: 188, Nombre: 'Hoja brillante de Heironeous', Tipo_dado: { Id: 4, Nombre: 'd10' }, Desglose_niveles: [],
            Prerrequisitos_flags: { deidad: true }, Prerrequisitos: { deidad: [{ Id_deidad: 9, Deidad: 'Heironeous', Opcional: 0, Frase: 'Deidad tutelar: Heironeous' }] } } as any]);
        expect(componente.deidadesElegibles.map((d) => d.Nombre)).toEqual(['Heironeous']);
        expect(componente.sinDeidadElegible).toBeFalse();
        expect(componente.deidadesTutelares).toEqual(['Hoja brillante de Heironeous: Deidad tutelar: Heironeous']);
    });

    it('las competencias directas: se quitan y se añaden del catálogo del motor, en el motor y en «Lo que cambia»', async () => {
        const componente = await crear({ rolActor: 'master' }, { colecciones: { competencia_arma: [{ idArma: 8, origen: 'Máster' }] } },
            { competencia_arma: [{ Id: 8, Nombre: 'Alabarda' }] });
        expect(componente.competencias.map((c) => [c.nombre, c.origen])).toEqual([['Alabarda', 'Máster']]);
        componente.svc.setCatalogoArmasDotes([{ Id: 8, Nombre: 'Alabarda' }, { Id: 30, Nombre: 'Espada larga' }]);
        componente.elegirTipoCompetencia('competencia_arma');
        expect(componente.opcionesCompetencia.map((o) => o.nombre)).toEqual(['Espada larga']);
        componente.quitarCompetencia(componente.competencias[0]);
        componente.anadirCompetencia(30);
        expect(componente.cambios).toEqual(['Quita la competencia con Alabarda', 'Añade la competencia con Espada larga']);
        expect((componente.svc.PersonajeCreacion.competencia_arma ?? []).map((c) => c.Nombre)).toEqual(['Espada larga']);
        expect(componente.opcionesCompetencia.map((o) => o.nombre)).toEqual(['Alabarda']);
        componente.quitarCompetencia(componente.competencias.find((c) => c.nueva)!);
        expect(componente.cambios).toEqual(['Quita la competencia con Alabarda']);
    });

    it('las competencias directas, en una campaña, solo las cambia su máster', async () => {
        const componente = await crear({}, { colecciones: { competencia_arma: [{ idArma: 8 }] } }, { competencia_arma: [{ Id: 8, Nombre: 'Alabarda' }] });
        componente.quitarCompetencia(componente.competencias[0]);
        expect(componente.cambios).toEqual([]);
    });

    describe('la montura que no llamó (tanda 8l)', () => {
        const FUENTE = {
            idClase: 10, nombreClase: 'Paladín', nivelActual: 5, idEspecial: 99, nombreEspecial: 'Montura especial',
            manualEspecial: { Id: 1, Nombre: 'Manual de prueba', Pagina: 55 }, nivelInicio: 5, divisor: 1, ajuste: 0, aporta: 5,
            lista: { id: 10, nombre: 'Paladín' }, soloListaPropia: false,
        };

        /** La corrección de un paladín con el hueco de la montura libre, con el selector que elige el caballo «Trueno». */
        async function conElHuecoLibre(reparto = false): Promise<CorregirFichaComponent> {
            const componente = await crear({});
            const svc = componente.svc;
            spyOn(svc, 'getEstadoCuposMontura').and.callFake(() => ({
                cuposDisponibles: (svc.PersonajeCreacion.Monturas ?? []).length > 0 ? 0 : 1, fuentesMascota: [FUENTE],
            }) as any);
            spyOn(svc, 'registrarMonturaSeleccionada').and.callFake((criatura: any, nombre: string) => {
                svc.PersonajeCreacion.Monturas = [{ ...criatura, Nombre: nombre }];
                return { registrado: true, razon: '' };
            });
            spyOn(svc, 'entradasDelSelectorDeMontura').and.returnValue({
                elegibles: [], bloqueados: [], nivelesRequeridos: {}, ajustes: {}, soloAcuaticos: false, nivelesDisponibles: [], nivelSeleccionado: null,
            } as any);
            spyOn(svc, 'iniciarDistribucionHabilidadesCompanero').and.returnValue(reparto);
            spyOn(svc, 'getMejorasPendientesDelCompanero').and.returnValue([]);
            spyOn(svc, 'registrarDotesPendientesDelCompanero').and.returnValue(0);
            spyOn((componente as any).selectores, 'abrir').and.resolveTo({ companero: { Id_companero: 40, Plantilla: { Id: 0 } }, nombre: 'Trueno' });
            motor.cuerpoDelMotor.and.callFake(() => ({
                personaje: {}, colecciones: {},
                ...((svc.PersonajeCreacion.Monturas ?? []).length > 0 ? { montura: { nombre: 'Trueno', idMonstruo: 40 } } : {}),
            }) as any);
            return componente;
        }

        it('se añade con el selector de la sesión, sale en «Lo que cambia» con el nombre de su aptitud y va en la ficha', async () => {
            const componente = await conElHuecoLibre();
            expect(componente.textosDeMascota('montura')?.etiqueta).toBe('Montura especial');
            expect(componente.textosDeMascota('montura')?.cita).toBe('(Manual de prueba, pág. 55)');
            fixture.detectChanges();
            expect(fixture.nativeElement.textContent).toContain('Llamar a una montura especial');
            await componente.anadirMascota('montura');
            expect(componente.error).toBe('');
            expect(componente.mascotasNuevas.montura).toBe('Trueno');
            expect(componente.cambios).toEqual(['Añade la montura especial Trueno']);
            expect(componente.puedeGuardar).toBeTrue();
            await componente.guardar();
            expect(sesiones.corregirFicha.calls.mostRecent().args[1].ficha.montura as any).toEqual({ nombre: 'Trueno', idMonstruo: 40 });
        });

        it('con rangos que repartir, no deja guardar hasta repartirlos; quitarla la saca del motor', async () => {
            const componente = await conElHuecoLibre(true);
            spyOn(componente.svc, 'puedeCerrarDistribucionHabilidades').and.returnValue(true);
            const cerrar = spyOn(componente.svc, 'cerrarDistribucionHabilidades').and.returnValue(null);
            await componente.anadirMascota('montura');
            expect(componente.repartiendoMascota).toBe('montura');
            expect(componente.puedeGuardar).toBeFalse();
            await componente.cerrarRangosDeLaMascota();
            expect(cerrar).toHaveBeenCalled();
            expect(componente.repartiendoMascota).toBeNull();
            expect(componente.puedeGuardar).toBeTrue();
            const quitar = spyOn(componente.svc, 'quitarMascota').and.callFake(() => { componente.svc.PersonajeCreacion.Monturas = []; });
            componente.quitarMascotaNueva('montura');
            expect(quitar).toHaveBeenCalledWith('montura');
            expect(componente.mascotasNuevas.montura).toBeUndefined();
            expect(componente.cambios).toEqual([]);
        });

        it('no se ofrece si ya la tiene, si la que perdió sigue perdida (se reemplaza desde la sesión, con su plazo) o si ninguna clase se la da', async () => {
            const sinCupos = await crear({});
            expect(sinCupos.textosDeMascota('montura')).toBeNull();
            TestBed.resetTestingModule();
            const conMontura = await crear({}, { montura: { nombre: 'Trueno', idMonstruo: 40 } });
            spyOn(conMontura.svc, 'getEstadoCuposMontura').and.returnValue({ cuposDisponibles: 1, fuentesMascota: [FUENTE] } as any);
            expect(conMontura.textosDeMascota('montura')).toBeNull();
            TestBed.resetTestingModule();
            const perdida = await crear({});
            spyOn(perdida.svc, 'getEstadoCuposMontura').and.returnValue({ cuposDisponibles: 1, fuentesMascota: [FUENTE] } as any);
            expect(perdida.textosDeMascota('montura')).not.toBeNull();
            (perdida as any).mascotasPerdidas.add('montura');
            expect(perdida.textosDeMascota('montura')).toBeNull();
        });
    });
    describe('el compañero y el familiar que no tiene (tanda 8m)', () => {
        const fuente = (idClase: number, nombreClase: string, idEspecial: number, nombreEspecial: string, pagina: number) => ({
            idClase, nombreClase, nivelActual: 3, idEspecial, nombreEspecial, manualEspecial: { Id: 1, Nombre: 'Manual de prueba', Pagina: pagina },
            nivelInicio: 1, divisor: 1, ajuste: 0, aporta: 3, lista: { id: idClase, nombre: nombreClase }, soloListaPropia: false,
        });
        const fila = (mascota: string) => ({ Mascota: mascota, Nivel: 1, Ajuste: 0, Plantilla: { Id: 0, Nombre: '' }, Clase: { Id: 5, Nombre: 'Druida' } });
        const LOBO = [{ Id: 48, Nombre: 'Lobo', Companero: true, Familiar: false, Oficial: true, Niveles_clase: [fila('companero')] }];
        const GATO = [{ Id: 11, Nombre: 'Gato', Companero: false, Familiar: true, Oficial: true, Niveles_clase: [fila('familiar')] }];

        it('el compañero se añade con el selector de la sesión, sale en «Lo que cambia» y va en la ficha; quitarlo lo saca del motor', async () => {
            const componente = await crear({});
            const svc = componente.svc;
            spyOn((componente as any).monstruoSvc, 'getMonstruosMascota').and.returnValue(of(LOBO));
            spyOn(svc, 'getEstadoCuposCompanero').and.callFake(() => ({
                cuposDisponibles: (svc.PersonajeCreacion.Companeros ?? []).length > 0 ? 0 : 1, fuentesMascota: [fuente(5, 'Druida', 29, 'Compañero animal', 35)],
            }) as any);
            const registrar = spyOn(svc, 'registrarCompaneroSeleccionado').and.callFake((criatura: any, nombre: string) => {
                svc.PersonajeCreacion.Companeros = [{ ...criatura, Nombre: nombre }];
                return { registrado: true, razon: '' } as any;
            });
            spyOn(svc, 'iniciarDistribucionHabilidadesCompanero').and.returnValue(false);
            spyOn(svc, 'getMejorasPendientesDelCompanero').and.returnValue([]);
            spyOn(svc, 'registrarDotesPendientesDelCompanero').and.returnValue(0);
            spyOn((componente as any).selectores, 'abrir').and.resolveTo({ companero: { Id_companero: 48, Plantilla: { Id: 0 } }, nombre: 'Colmillo' });
            motor.cuerpoDelMotor.and.callFake(() => ({
                personaje: {}, colecciones: {},
                ...((svc.PersonajeCreacion.Companeros ?? []).length > 0 ? { companero: { nombre: 'Colmillo', idMonstruo: 48 } } : {}),
            }) as any);

            expect(componente.textosDeMascota('companero')?.cita).toBe('(Manual de prueba, pág. 35)');
            expect(componente.textosDeMascota('familiar')).toBeNull();
            fixture.detectChanges();
            expect(fixture.nativeElement.textContent).toContain(componente.textosDeMascota('companero')!.obtener);
            await componente.anadirMascota('companero');
            expect(componente.error).toBe('');
            expect(registrar).toHaveBeenCalled();
            expect(componente.mascotasNuevas.companero).toBe('Colmillo');
            expect(componente.cambios).toEqual([`Añade ${componente.textosDeMascota('companero')!.queConArticulo} Colmillo`]);
            expect(componente.puedeGuardar).toBeTrue();
            await componente.guardar();
            const ficha = sesiones.corregirFicha.calls.mostRecent().args[1].ficha as any;
            expect([ficha.companero, ficha.familiar, ficha.montura]).toEqual([{ nombre: 'Colmillo', idMonstruo: 48 }, undefined, undefined]);
        });

        it('quitar el compañero añadido lo saca del motor y de «Lo que cambia»', async () => {
            const componente = await crear({});
            spyOn(componente.svc, 'getEstadoCuposCompanero').and.returnValue({ cuposDisponibles: 1, fuentesMascota: [fuente(5, 'Druida', 29, 'Compañero animal', 35)] } as any);
            componente.mascotasNuevas = { companero: 'Colmillo' };
            const quitar = spyOn(componente.svc, 'quitarMascota');
            componente.quitarMascotaNueva('companero');
            expect(quitar).toHaveBeenCalledWith('companero');
            expect(componente.mascotasNuevas).toEqual({});
            expect(componente.cambios).toEqual([]);
        });

        it('el familiar va en la ficha con la mitad de los PG de su amo y su amo gana las dotes con su origen (Alerta)', async () => {
            const componente = await crear({});
            const svc = componente.svc;
            spyOn((componente as any).monstruoSvc, 'getMonstruosMascota').and.returnValue(of(GATO));
            spyOn(svc, 'getEstadoCuposFamiliar').and.callFake(() => ({
                cuposDisponibles: (svc.PersonajeCreacion.Familiares ?? []).length > 0 ? 0 : 1, fuentesMascota: [fuente(9, 'Mago', 47, 'Convocar a un familiar', 44)],
            }) as any);
            spyOn(svc, 'registrarFamiliarSeleccionado').and.callFake((criatura: any, nombre: string) => {
                svc.PersonajeCreacion.Familiares = [{ ...criatura, Nombre: nombre }];
                return { registrado: true, razon: '' } as any;
            });
            const iniciar = spyOn(svc, 'iniciarDistribucionHabilidadesCompanero');
            spyOn((componente as any).selectores, 'abrir').and.resolveTo({ familiar: { Id_familiar: 11, Plantilla: { Id: 0 } }, nombre: 'Bigotes' });
            motor.cuerpoDelMotor.and.callFake(() => ((svc.PersonajeCreacion.Familiares ?? []).length > 0
                ? { personaje: {}, colecciones: { dotes: [{ idDote: 30, idExtra: 0, origen: 'Familiar' }] }, familiar: { nombre: 'Bigotes', idMonstruo: 11, vida: 1 } }
                : { personaje: {}, colecciones: {} }) as any);

            await componente.anadirMascota('familiar');
            expect(componente.error).toBe('');
            expect(iniciar).not.toHaveBeenCalled();
            expect(componente.mascotasNuevas.familiar).toBe('Bigotes');
            await componente.guardar();
            const ficha = sesiones.corregirFicha.calls.mostRecent().args[1].ficha as any;
            expect(ficha.familiar).toEqual(jasmine.objectContaining({ nombre: 'Bigotes', idMonstruo: 11, vida: 6 }));
            expect(ficha.colecciones.dotes).toEqual([{ idDote: 30, idExtra: 0, origen: 'Familiar' }]);
        });

        it('el familiar que ganó en una subida cuesta las po que da la API, de su saldo o pagadas por otro (E4 de la revisión de la 8m)', async () => {
            const componente = await crear({}, {}, { Dinero: { po: 50 } });
            spyOn(componente.svc, 'getEstadoCuposFamiliar').and.returnValue({ cuposDisponibles: 1, fuentesMascota: [fuente(9, 'Mago', 47, 'Convocar a un familiar', 44)] } as any);
            (componente as any).costesDeLasMascotas = [{ mascota: 'familiar', poObtener: 100, poAlCorregir: 100 }];
            expect(componente.poDeLaMascotaNueva('familiar')).toBe(0);
            componente.mascotasNuevas = { familiar: 'Bigotes' };
            expect(componente.poDeLaMascotaNueva('familiar')).toBe(100);
            expect(componente.cambios).toEqual([`Añade ${componente.textosDeMascota('familiar')!.queConArticulo} Bigotes: paga ${componente.precio(100)}`]);
            // 50 po no llegan («Le faltan 50 po.» junto al botón); si las paga otro, sí, y va en el cuerpo.
            expect(componente.puedeGuardar).toBeFalse();
            expect(componente.leFaltanPo).toBe('Le faltan 50 po.');
            componente.poPagadasPorOtro = true;
            expect(componente.puedeGuardar).toBeTrue();
            await componente.guardar();
            expect(sesiones.corregirFicha.calls.mostRecent().args[1].poPagadasPorOtro).toBeTrue();
        });

        it('el familiar de la clase del alta no cuesta nada ni manda «poPagadasPorOtro»', async () => {
            const componente = await crear({}, {}, { Dinero: { po: 0 } });
            spyOn(componente.svc, 'getEstadoCuposFamiliar').and.returnValue({ cuposDisponibles: 1, fuentesMascota: [fuente(9, 'Mago', 47, 'Convocar a un familiar', 44)] } as any);
            (componente as any).costesDeLasMascotas = [{ mascota: 'familiar', poObtener: 100, poAlCorregir: 0 }];
            componente.mascotasNuevas = { familiar: 'Bigotes' };
            componente.poPagadasPorOtro = true;
            expect(componente.puedeGuardar).toBeTrue();
            await componente.guardar();
            expect(sesiones.corregirFicha.calls.mostRecent().args[1].poPagadasPorOtro).toBeUndefined();
        });

        it('no se ofrece si ya lo tiene o si el que perdió sigue perdido', async () => {
            const conFamiliar = await crear({}, { familiar: { nombre: 'Bigotes', idMonstruo: 11 } });
            spyOn(conFamiliar.svc, 'getEstadoCuposFamiliar').and.returnValue({ cuposDisponibles: 1, fuentesMascota: [] } as any);
            expect(conFamiliar.textosDeMascota('familiar')).toBeNull();
            TestBed.resetTestingModule();
            const perdido = await crear({});
            spyOn(perdido.svc, 'getEstadoCuposCompanero').and.returnValue({ cuposDisponibles: 1, fuentesMascota: [] } as any);
            expect(perdido.textosDeMascota('companero')).not.toBeNull();
            (perdido as any).mascotasPerdidas.add('companero');
            expect(perdido.textosDeMascota('companero')).toBeNull();
        });
    });
});
