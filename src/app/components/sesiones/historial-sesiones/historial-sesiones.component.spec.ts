import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import Swal from 'sweetalert2';
import { Personaje } from 'src/app/interfaces/personaje';
import { ArmaService } from 'src/app/services/arma.service';
import { ArmaduraService } from 'src/app/services/armadura.service';
import { AlineamientoService } from 'src/app/services/alineamiento.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { ConjuroService } from 'src/app/services/conjuro.service';
import { DeidadService } from 'src/app/services/deidad.service';
import { DoteService } from 'src/app/services/dote.service';
import { TrucoService } from 'src/app/services/truco.service';
import { EquipoService } from 'src/app/services/equipo.service';
import { ManualService } from 'src/app/services/manual.service';
import { CampanaService } from 'src/app/services/campana.service';
import { Auth } from '@angular/fire/auth';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { PlantillaService } from 'src/app/services/plantilla.service';
import { UserSettingsService } from 'src/app/services/user-settings.service';
import { RazaService } from 'src/app/services/raza.service';
import { PersonajeService } from 'src/app/services/personaje.service';
import { SesionesService, leerHistorial, leerRespuestaSesion } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { crearDetalleApi } from 'src/testing/personaje-detalle-api';
import { respuestaSesiones } from 'src/testing/sesiones-api';
import { HistorialSesionesComponent } from './historial-sesiones.component';

/** El personaje de las capturas (`rol_dev`, transacción deshecha): su ficha con su id y sus PX. */
function fichaCapturada(): Personaje {
    const personajes = new PersonajeService({ currentUser: null } as any, {} as any);
    return personajes.fichaDeApi(crearDetalleApi({ i: 129, n: 'Prueba guerrero', experiencia: respuestaSesiones<any>('historial').experiencia }));
}

describe('HistorialSesionesComponent', () => {
    let fixture: ComponentFixture<HistorialSesionesComponent>;
    let component: HistorialSesionesComponent;
    let sesiones: jasmine.SpyObj<SesionesService>;
    let puerta: SubidaNivelPuertaService;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const textos = (selector: string): string[] =>
        Array.from(elemento().querySelectorAll(selector)).map((nodo) => `${nodo.textContent ?? ''}`.replace(/\s+/g, ' ').trim());
    /** El texto de un botón sin el de sus iconos («add», «arrow_back»). */
    const sinIconos = (nodo: Element): string => Array.from(nodo.childNodes)
        .filter((hijo) => !(hijo instanceof Element && hijo.tagName === 'MAT-ICON'))
        .map((hijo) => hijo.textContent ?? '').join(' ').replace(/\s+/g, ' ').trim();
    const boton = (texto: string): HTMLButtonElement | undefined =>
        Array.from(elemento().querySelectorAll<HTMLButtonElement>('button')).find((b) => sinIconos(b) === texto);

    async function crear(captura: 'historial' | 'historial_con_abierta' | 'historial_ajeno'): Promise<void> {
        sesiones.historial.and.resolveTo(leerHistorial(respuestaSesiones(captura)));
        fixture = TestBed.createComponent(HistorialSesionesComponent);
        component = fixture.componentInstance;
        component.pj = fichaCapturada();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    beforeEach(async () => {
        sesiones = jasmine.createSpyObj<SesionesService>('SesionesService', ['historial', 'abrir', 'reabrir', 'apuntar', 'recuperarSuCuerpo', 'viasDeEspecie']);
        await TestBed.configureTestingModule({
            imports: [HistorialSesionesComponent],
            providers: [
                { provide: SesionesService, useValue: sesiones },
                { provide: ComercioService, useValue: {} },
                { provide: RazaService, useValue: { getRazas: () => of([]) } },
                { provide: CampanaService, useValue: {} },
                { provide: Auth, useValue: { currentUser: { uid: 'u' } } },
                { provide: UserSettingsService, useValue: {} },
                { provide: MotorDesdeFichaService, useValue: {} },
                { provide: PlantillaService, useValue: { getPlantilla: (id: number) => of({
                    Id: id, Nombre: 'Una', Nacimiento: id !== 9, Se_pierde: id === 22 ? { Causas: [{ Clave: 'lejos', Nombre: 'Lejos', Texto: '', Manual: {} }], Conserva: [] } : null,
                }) } },
                { provide: ManualService, useValue: {} },
                { provide: ArmaService, useValue: { getArmas: () => of([]) } },
                { provide: ArmaduraService, useValue: { getArmaduras: () => of([]) } },
                { provide: EquipoService, useValue: { getMuniciones: () => of([]) } },
                { provide: ConjuroService, useValue: { getConjuros: () => of([]) } },
                { provide: AlineamientoService, useValue: { getAlineamientosBasicosCatalogo: () => of([]) } },
                { provide: DeidadService, useValue: { getDeidades: () => of([]) } },
                { provide: TrucoService, useValue: { getTrucos: () => of([]) } },
                { provide: DoteService, useValue: { getDotes: () => of([]) } },
            ],
        }).compileComponents();
        puerta = TestBed.inject(SubidaNivelPuertaService);
    });

    it('la sesión de juego abierta arriba con «Seguir la sesión»; las cerradas de la más nueva a la más vieja y la 0 al final', async () => {
        await crear('historial_con_abierta');

        expect(textos('.historial__titulo--escritorio')).toEqual(['Sesión 2', 'Sesión 1 · El camino de Zorvintal', 'Sesión 0 · Creación']);
        const [abierta, primera] = Array.from(elemento().querySelectorAll('.historial__sesion'));
        expect(abierta.classList).toContain('historial__sesion--abierta');
        expect(abierta.querySelector('.historial__estado')?.textContent).toContain('Abierta');
        expect(boton('Seguir la sesión')).toBeTruthy();
        // Una línea por evento, con la frase de la API tal cual.
        const lineas = Array.from(primera.querySelectorAll('.historial__eventos li')).map((li) => li.textContent?.trim());
        expect(lineas).toEqual(leerHistorial(respuestaSesiones('historial_con_abierta')).sesiones[1].eventos.map((e) => e.texto));
        expect(primera.querySelector('.historial__fecha')?.textContent).toBe('12 nov 2026');
        expect(primera.querySelector('.historial__notas')?.textContent).toContain('Secreto del máster');
        // Con una sesión de juego abierta no se abre otra.
        expect(boton('Nueva sesión')).toBeUndefined();
    });

    it('lo de cada escena no llena la sesión: la muerte sí sale; lo demás, con «Ver todo»', async () => {
        await crear('historial_con_abierta');
        const datos = leerHistorial(respuestaSesiones('historial_con_abierta'));
        const abierta = datos.sesiones[2];
        const de = (id: number, tipo: 'estado' | 'descanso', texto: string): any => ({ id, tipo, texto, deshacible: false });
        abierta.eventos = [de(91, 'estado', 'PG 38 → 21'), de(92, 'descanso', 'descansó una noche')];
        const pintar = async (): Promise<void> => {
            sesiones.historial.and.resolveTo(datos);
            await component.cargar();
            fixture.changeDetectorRef.markForCheck();
            fixture.detectChanges();
        };
        const lineas = (): string[] => Array.from(elemento().querySelector('.historial__sesion')!.querySelectorAll('.historial__eventos li')).map((li) => li.textContent!.trim());
        await pintar();
        expect(lineas()).toEqual([]);
        expect(elemento().querySelector('.historial__sesion')!.textContent).not.toContain('Todavía no ha pasado nada');
        abierta.eventos = [...abierta.eventos, de(93, 'estado', 'murió (la cripta)')];
        abierta.relato = 'Sesión 2 · murió (la cripta).';
        await pintar();
        expect(lineas()).toEqual(['murió (la cripta)']);
        boton('Ver todo (2 más)')!.click();
        fixture.detectChanges();
        expect(lineas()).toEqual(['PG 38 → 21', 'descansó una noche', 'murió (la cripta)']);
        boton('Ver menos')!.click();
        fixture.detectChanges();
        expect(lineas()).toEqual(['murió (la cripta)']);
    });

    it('vivo, «Ha muerto», que se confirma y se apunta con de qué; muerto, «Volver a la vida»; nunca los dos', async () => {
        await crear('historial');
        expect(boton('Ha muerto')).withContext('sin sesión de juego abierta').toBeUndefined();
        await crear('historial_con_abierta');
        expect(boton('Volver a la vida')).toBeUndefined();
        const preguntar = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
        sesiones.apuntar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('abrir_2')));
        const hechas: number[] = [];
        puerta.subidasHechas$.subscribe((id) => hechas.push(id));
        await component.haMuerto();
        expect(sesiones.apuntar).not.toHaveBeenCalled();

        preguntar.and.resolveTo({ isConfirmed: true, value: ' Un dragón ' } as any);
        boton('Ha muerto')!.click();
        await fixture.whenStable();
        expect(sesiones.apuntar).toHaveBeenCalledOnceWith(129, jasmine.objectContaining({ numero: 2, version: component.abiertaDeJuego!.version }),
            { tipo: 'estado', comoEsta: { muerto: true }, concepto: 'Un dragón' });
        expect(hechas).toEqual([129]);

        // La ficha vuelta a leer, y de nuevo al deshacerlo.
        for (const muerto of [true, false]) {
            fixture.componentRef.setInput('pj', { ...component.pj, Muerto: muerto });
            fixture.detectChanges();
            expect([!!boton('Ha muerto'), !!boton('Volver a la vida')]).toEqual([!muerto, muerto]);
        }

        // Ya vivo, un cambio pendiente sigue abriendo la vuelta con su conjuro.
        component.volverALaVida({ idConjuro: 70, causa: 'Una druida' });
        expect(component.vuelta?.idConjuro).toBe(70);

        preguntar.and.resolveTo({ isConfirmed: true, value: '' } as any);
        sesiones.apuntar.and.rejectWith(new Error('No se puede.'));
        await component.haMuerto();
        expect(sesiones.apuntar.calls.mostRecent().args[2]).toEqual({ tipo: 'estado', comoEsta: { muerto: true } });
        expect(component.error).toContain('No se puede.');
        expect(hechas).toEqual([129]);
    });

    it('«Recuperar su cuerpo» solo si tiene otro; también así adquiere una raza mutada', async () => {
        await crear('historial_con_abierta');
        expect(boton('Recuperar su cuerpo')).toBeUndefined();
        expect(boton('Adquirir una raza mutada')).toBeTruthy();

        fixture.componentRef.setInput('pj', { ...component.pj, Cuerpo: { Id: 77, Nombre: 'Orco' } });
        fixture.detectChanges();
        expect(boton('Adquirir una raza mutada')).toBeTruthy();
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true, value: 'Un deseo' } as any);
        sesiones.recuperarSuCuerpo.and.resolveTo();
        const hechas: number[] = [];
        puerta.subidasHechas$.subscribe((id) => hechas.push(id));
        boton('Recuperar su cuerpo')!.click();
        await fixture.whenStable();
        expect(sesiones.recuperarSuCuerpo).toHaveBeenCalledOnceWith(129, { version: component.abiertaDeJuego!.version, concepto: 'Un deseo' });
        expect(hechas).toEqual([129]);

        // Desde un cambio pendiente, con lo que lo causó ya puesto.
        await component.recuperarSuCuerpo('Deseo');
        expect(((Swal.fire as unknown as jasmine.Spy).calls.mostRecent().args[0] as any).inputValue).toBe('Deseo');
        expect(hechas).toEqual([129, 129]);
    });

    it('el cuerpo de quien cambió de especie ya es el suyo: no lo recupera; el de quien después se reencarnó, sí', async () => {
        await crear('historial_con_abierta');
        sesiones.viasDeEspecie.and.resolveTo([{ clave: 'via_a' }] as any);
        for (const [clave, sale] of [['via_a', false], ['reencarnar', true]] as const) {
            fixture.componentRef.setInput('pj', { ...component.pj, Cuerpo: { Id: 77, Nombre: 'Orco', Via: { Clave: clave, Nombre: 'Así' } } });
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.changeDetectorRef.markForCheck();
            fixture.detectChanges();
            expect(!!boton('Recuperar su cuerpo')).withContext(clave).toBe(sale);
        }
        expect(sesiones.viasDeEspecie).toHaveBeenCalledTimes(1);
    });

    it('«Quitar plantilla»: quien decide la ficha, las que adquirió y las heredadas que tienen su regla; un cambio pendiente la abre con la suya', async () => {
        await crear('historial_con_abierta');
        const poner = async (...plantillas: [number, boolean][]): Promise<void> => {
            fixture.componentRef.setInput('pj', { ...component.pj, Plantillas: plantillas.map(([Id, Heredada]) => ({ Id, Nombre: `P${Id}`, Heredada })) });
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.changeDetectorRef.markForCheck();
            fixture.detectChanges();
        };
        component.datos = { ...component.datos!, decideLaFicha: true };
        await poner();
        expect(boton('Quitar plantilla')).toBeUndefined();
        await poner([21, true]);
        expect(boton('Quitar plantilla')).withContext('nació con ella').toBeUndefined();
        await poner([9, false], [21, true], [22, true]);
        expect(component.plantillasQuitables.map((p) => p.id)).toEqual([9, 22]);
        component.volverALaVida();
        component.quitarPlantilla({ plantilla: { id: 9, nombre: 'P9' }, causa: null });
        expect(component.vuelta).toBeNull();
        for (let i = 0; i < 2; i++) {
            fixture.changeDetectorRef.markForCheck();
            fixture.detectChanges();
            await fixture.whenStable();
        }
        expect(elemento().querySelector('app-quitar-plantilla')!.textContent).toContain('P9');
        component.alTerminarSinPlantilla();
        component.datos = { ...component.datos!, decideLaFicha: false };
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
        expect(elemento().querySelector('app-quitar-plantilla')).toBeNull();
        expect(boton('Quitar plantilla')).toBeUndefined();
    });

    it('«Cambiar de especie»: solo quien decide la ficha y si su campaña lo permite; el máster se la salta', async () => {
        await crear('historial_con_abierta');
        sesiones.viasDeEspecie.and.resolveTo([]);
        const sale = (decideLaFicha: boolean, rolActor: string, permitir: boolean | null): boolean => {
            component.datos = { ...component.datos!, decideLaFicha, rolActor } as any;
            fixture.componentRef.setInput('pj', { ...component.pj, PoliticaCompra: permitir === null ? null : { permitirCambioDeEspecie: permitir } });
            fixture.detectChanges();
            return !!boton('Cambiar de especie');
        };
        expect(sale(false, 'jugador', null)).toBeFalse();
        expect(sale(true, 'jugador', null)).toBeTrue();
        expect(sale(true, 'jugador', false)).toBeFalse();
        expect(sale(true, 'jugador', true)).toBeTrue();
        expect(sale(true, 'master', false)).toBeTrue();
        boton('Cambiar de especie')!.click();
        fixture.detectChanges();
        expect(elemento().querySelector('app-cambiar-de-especie')).not.toBeNull();
        expect(boton('Adquirir una raza mutada')).toBeUndefined();
        component.alTerminarEspecie();
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
        expect(elemento().querySelector('app-cambiar-de-especie')).toBeNull();
    });

    it('sin sesión de juego abierta: «Nueva sesión» y «Reabrir» solo en la última', async () => {
        await crear('historial');

        expect(boton('Nueva sesión')).toBeTruthy();
        const reabrir = Array.from(elemento().querySelectorAll('.historial__sesion')).map((li) => !!Array.from(li.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Reabrir'));
        expect(reabrir).toEqual([true, false]);
    });

    it('quien ve la ficha sin apuntar: ni «Nueva sesión», ni «Reabrir», ni notas', async () => {
        await crear('historial_ajeno');

        expect(boton('Nueva sesión')).toBeUndefined();
        expect(boton('Reabrir')).toBeUndefined();
        expect(elemento().querySelector('.historial__notas')).toBeNull();
        expect(textos('.historial__eventos li').some((texto) => texto.startsWith('nota'))).toBeFalse();
    });

    it('«Ver la ficha en esta sesión» pide esa versión con la última sesión para las flechas', async () => {
        await crear('historial_con_abierta');
        const verVersion = jasmine.createSpy('alVerVersion');
        component.alVerVersion = verVersion;

        Array.from(elemento().querySelectorAll<HTMLButtonElement>('.historial__sesion'))[1]
            .querySelector<HTMLButtonElement>('.historial__pie .ficha-enlace')!.click();

        expect(verVersion).toHaveBeenCalledWith(1, 2);
    });

    it('«Nueva sesión» abre la siguiente con su título y entra en su panel', async () => {
        await crear('historial');
        const alCambiar = jasmine.createSpy('alCambiar');
        component.alCambiar = alCambiar;
        const abierta = leerRespuestaSesion(respuestaSesiones('abrir_2'));
        sesiones.abrir.and.resolveTo(abierta);
        sesiones.historial.and.resolveTo(leerHistorial(respuestaSesiones('historial_con_abierta')));

        boton('Nueva sesión')!.click();
        fixture.detectChanges();
        component.nuevaTitulo = '  La mina inundada ';
        await component.abrirNueva();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(sesiones.abrir).toHaveBeenCalledWith(129, { titulo: 'La mina inundada' });
        expect(alCambiar).toHaveBeenCalledWith(abierta.experiencia);
        expect(component.enElPanel).toBeTrue();
        expect(elemento().querySelector('.sesion__tipo')?.textContent).toContain('Sesión 2 · Abierta');

        // «Volver al historial» deja la lista al día.
        boton('Volver al historial')!.click();
        fixture.detectChanges();
        expect(component.enElPanel).toBeFalse();
    });

    it('«Adquirir una raza mutada»: solo con una sesión de juego abierta y sin raza mutada; abre su pestaña', async () => {
        await crear('historial');
        expect(boton('Adquirir una raza mutada')).withContext('sin sesión de juego abierta').toBeUndefined();

        await crear('historial_con_abierta');
        expect(boton('Adquirir una plantilla')).toBeTruthy();
        const pedidas: number[] = [];
        puerta.solicitudes$.subscribe((s) => s.modo === 'mutacion' && pedidas.push(s.idPersonaje));
        boton('Adquirir una raza mutada')!.click();
        expect(pedidas).toEqual([129]);

        // Con una raza mutada ya (su raza base en la ficha), no: no se pone una mutación sobre otra.
        component.pj = { ...component.pj, RazaBase: { Id: 25, Nombre: 'Humano' } } as Personaje;
        fixture.detectChanges();
        expect(boton('Adquirir una raza mutada')).toBeUndefined();
        expect(boton('Adquirir una plantilla')).toBeTruthy();
    });

    it('«Añadir DG raciales» (tanda 5c): con una sesión de juego abierta y `avanceDgDisponible`; con sus DG máximos, desactivado con el motivo', async () => {
        const disponible = { dgs: 4, dgsMaximos: 12, dado: 8, opciones: [{ dgs: 5, tamano: null, vd: 4, dgsAnadidos: 1, dotes: 0, mejoras: [],
            puntosHabilidad: 1, admitida: true, motivo: null }] };
        await crear('historial');
        component.pj = { ...component.pj, AvanceDgDisponible: disponible } as Personaje;
        fixture.detectChanges();
        expect(boton('Añadir DG raciales')).withContext('sin sesión de juego abierta').toBeUndefined();

        await crear('historial_con_abierta');
        expect(boton('Añadir DG raciales')).withContext('su raza no avanza').toBeUndefined();
        component.pj = { ...component.pj, AvanceDgDisponible: disponible } as Personaje;
        fixture.detectChanges();
        const pedidas: number[] = [];
        puerta.solicitudes$.subscribe((s) => s.modo === 'dgRacial' && pedidas.push(s.idPersonaje));
        expect(boton('Añadir DG raciales')!.querySelector('mat-icon')?.textContent).toContain('trending_up');
        boton('Añadir DG raciales')!.click();
        expect(pedidas).toEqual([129]);

        component.pj = { ...component.pj, AvanceDgDisponible: { ...disponible, dgs: 12, opciones: [] } } as Personaje;
        fixture.detectChanges();
        const alMaximo = boton('Añadir DG raciales')!;
        expect(alMaximo.getAttribute('aria-disabled')).toBe('true');
        expect(component.avanceDgAlMaximo).toBeTrue();
        alMaximo.click();
        expect(pedidas).toEqual([129]);
    });

    it('«Devolver la vida»: solo si su raza es una mutada con clase de monstruo (la clase que la tiene como `Mutacion`); abre su pestaña', async () => {
        await crear('historial_con_abierta');
        expect(boton('Devolver la vida')).withContext('sin raza mutada').toBeUndefined();

        // Una mutada sin clase de monstruo (la prole de Bahamut): no.
        component.pj = { ...component.pj, Raza: { ...component.pj.Raza, Id: 1009 }, RazaBase: { Id: 2, Nombre: 'Enano' } } as Personaje;
        fixture.detectChanges();
        expect(boton('Devolver la vida')).toBeUndefined();

        // Su progresión racial por pasos no es una clase de monstruo.
        component.clases = [{ Id: 911, Nombre: 'Drow', Mutacion: { Id: 1009, Nombre: 'Drow' }, Desglose_niveles: [{ Nivel: 1, Nivel_personaje: 2 }] } as any];
        fixture.detectChanges();
        expect(boton('Devolver la vida')).toBeUndefined();

        component.clases = [{ Id: 482, Nombre: 'Engendro vampírico', Mutacion: { Id: 1009, Nombre: 'Engendro vampírico' } } as any];
        fixture.detectChanges();
        const pedidas: number[] = [];
        puerta.solicitudes$.subscribe((s) => s.modo === 'vuelta' && pedidas.push(s.idPersonaje));
        boton('Devolver la vida')!.click();
        expect(pedidas).toEqual([129]);
    });

    it('«Intercambiar niveles» (tanda 8f): solo si una clase del catálogo deja intercambiar los de una ex clase suya; abre su pestaña', async () => {
        await crear('historial_con_abierta');
        expect(boton('Intercambiar niveles')).withContext('sin ex clase').toBeUndefined();

        component.clases = [{ Id: 34, Nombre: 'Guardia negro', Nivel_max_claseo: 10, Nivel_max_epico: 40, Dote_epica_cada: 3, Intercambio_ex_clase: [{ Clase_ex: { Id: 11, Nombre: 'Paladín' }, Nivel_ex: 11 }] } as any];
        component.pj = { ...component.pj, desgloseClases: [{ Id: 11, Nombre: 'Paladín', Nivel: 10, Ex: { Nombre: 'Ex paladín' } }] } as Personaje;
        fixture.detectChanges();
        expect(boton('Intercambiar niveles')).withContext('con 10 de paladín').toBeUndefined();

        // Paladín 12 y guardia negro 10, sin niveles épicos: el guardia negro no pasa de su tabla (C1 de la revisión).
        component.pj = { ...component.pj, desgloseClases: [{ Id: 11, Nombre: 'Paladín', Nivel: 12, Ex: { Nombre: 'Ex paladín' } }, { Id: 34, Nombre: 'Guardia negro', Nivel: 10 }] } as Personaje;
        fixture.detectChanges();
        expect(boton('Intercambiar niveles')).withContext('con guardia negro 10 y sin niveles épicos').toBeUndefined();

        component.pj = { ...component.pj, desgloseClases: [{ Id: 11, Nombre: 'Paladín', Nivel: 12, Ex: { Nombre: 'Ex paladín' } }] } as Personaje;
        fixture.detectChanges();
        const pedidas: number[] = [];
        puerta.solicitudes$.subscribe((s) => s.modo === 'intercambio' && pedidas.push(s.idPersonaje));
        boton('Intercambiar niveles')!.click();
        expect(pedidas).toEqual([129]);
    });

    it('una subida hecha de este personaje vuelve a leer el historial', async () => {
        await crear('historial');
        sesiones.historial.calls.reset();

        puerta.subidaHecha(999);
        puerta.subidaHecha(129);

        expect(sesiones.historial).toHaveBeenCalledOnceWith(129);
    });

    it('si no carga, lo dice y deja reintentar', async () => {
        sesiones.historial.and.rejectWith(new Error('No hay conexión con Rol.'));
        fixture = TestBed.createComponent(HistorialSesionesComponent);
        fixture.componentInstance.pj = fichaCapturada();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(elemento().querySelector('.bloque-error')?.textContent).toContain('No hay conexión con Rol.');
        sesiones.historial.and.resolveTo(leerHistorial(respuestaSesiones('historial')));
        boton('Reintentar')!.click();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(textos('.historial__titulo--escritorio').length).toBe(2);
    });
});
