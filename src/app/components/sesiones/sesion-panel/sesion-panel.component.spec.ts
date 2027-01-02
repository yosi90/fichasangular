import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { EMPTY, of } from 'rxjs';
import Swal from 'sweetalert2';
import { NuevoTesoroComponent } from 'src/app/components/botin/nuevo-tesoro/nuevo-tesoro.component';
import { TiendaSesionComponent } from 'src/app/components/sesiones/tienda-sesion/tienda-sesion.component';
import { Personaje } from 'src/app/interfaces/personaje';
import { RespuestaSesion } from 'src/app/interfaces/sesiones';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { AlineamientoService } from 'src/app/services/alineamiento.service';
import { ArmaService } from 'src/app/services/arma.service';
import { ArmaduraService } from 'src/app/services/armadura.service';
import { BotinService } from 'src/app/services/botin.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { ConjuroService } from 'src/app/services/conjuro.service';
import { DeidadService } from 'src/app/services/deidad.service';
import { DoteService } from 'src/app/services/dote.service';
import { EquipoService } from 'src/app/services/equipo.service';
import { ManualService } from 'src/app/services/manual.service';
import { MonstruoService } from 'src/app/services/monstruo.service';
import { TamanoService } from 'src/app/services/tamano.service';
import { PersonajeService } from 'src/app/services/personaje.service';
import { SesionesService, leerHistorial, leerRespuestaSesion } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { TrucoService, leerTrucos } from 'src/app/services/truco.service';
import { POLITICA_TIENDA_LIBRE } from 'src/app/services/utils/tienda-equipo';
import { crearPoblaciones } from 'src/testing/comercio';
import { crearEquipoFichaApi } from 'src/testing/equipo-api';
import { crearDetalleApi } from 'src/testing/personaje-detalle-api';
import { respuestaSesiones } from 'src/testing/sesiones-api';
import { SesionPanelComponent } from './sesion-panel.component';

const BOLA_DE_FUEGO = { Id: 72, Nombre: 'Bola de fuego', Escuela: { Id: 5 }, Descriptores: [{ Id: 6, Nombre: 'Fuego' }] } as any;

describe('SesionPanelComponent', () => {
    // Los trucos de la caché (`Trucos`): Ataca, Busca, Ataca (todas las criaturas) y los fines Monta (Int 1) y Combate montado (Int 2).
    const TRUCOS = leerTrucos({
        1: { Id: 1, Nombre: 'Ataca', Coste: 1, Cd: 20, Oficial: true },
        2: { Id: 2, Nombre: 'Busca', Coste: 1, Cd: 15, Oficial: true },
        3: { Id: 3, Nombre: 'Ataca (todas las criaturas)', Coste: 2, Cd: 20, Oficial: true, Sustituye: { Id: 1, Nombre: 'Ataca' } },
        4: { Id: 4, Nombre: 'Monta', Coste: 3, Es_fin: true, Int_minima: 1, Oficial: true, Trucos: [{ Id: 5, Nombre: 'Junta' }] },
        6: { Id: 6, Nombre: 'Combate montado', Coste: 6, Es_fin: true, Int_minima: 2, Oficial: true, Sustituye: { Id: 4, Nombre: 'Monta' } },
    });
    let fixture: ComponentFixture<SesionPanelComponent>;
    let component: SesionPanelComponent;
    let sesiones: jasmine.SpyObj<SesionesService>;
    let alCambiar: jasmine.Spy;
    let comercio: jasmine.SpyObj<ComercioService>;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const limpio = (nodo: Element | null | undefined) => `${nodo?.textContent ?? ''}`.replace(/\s+/g, ' ').trim();
    const boton = (texto: string): HTMLButtonElement | undefined =>
        Array.from(elemento().querySelectorAll<HTMLButtonElement>('button')).find((b) => limpio(b) === texto);

    /** La ficha de ahora, con una daga en el equipo, la penalización de PX que se pida y lo que se cambie de la de la API. */
    function ficha(porcentaje = 0, api: Record<string, any> = {}): Personaje {
        const pj = new PersonajeService({ currentUser: null } as any, {} as any).fichaDeApi(crearDetalleApi({
            i: 129, n: 'Prueba guerrero', experiencia: respuestaSesiones<any>('venta').experiencia, ...api,
        }));
        pj.Equipo = [crearEquipoFichaApi()['equipo'][0]].map((pieza: any) => ({ ...pieza, id: 33, nombre: 'Daga', cantidad: 2 })) as any;
        pj.Penalizacion_experiencia = { porcentaje, penalizadas: [], referencia: null, predilectas: [] };
        return pj;
    }

    function crear(cambios: Partial<SesionPanelComponent> = {}, captura: 'venta' | 'experiencia' = 'venta'): void {
        const respuesta = leerRespuestaSesion(respuestaSesiones(captura));
        fixture = TestBed.createComponent(SesionPanelComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('pj', ficha());
        fixture.componentRef.setInput('sesion', respuesta.sesion);
        fixture.componentRef.setInput('experiencia', respuesta.experiencia);
        fixture.componentRef.setInput('puedeApuntar', true);
        fixture.componentRef.setInput('veNotas', true);
        fixture.componentRef.setInput('alCambiar', alCambiar);
        for (const [clave, valor] of Object.entries(cambios))
            fixture.componentRef.setInput(clave, valor);
        fixture.detectChanges();
    }

    async function estable(): Promise<void> {
        // Dos vueltas: con campaña, antes de la tienda se leen sus poblaciones.
        for (let vuelta = 0; vuelta < 2; vuelta++) {
            await new Promise((seguir) => setTimeout(seguir));
            await fixture.whenStable();
            fixture.detectChanges();
        }
    }

    beforeEach(async () => {
        sesiones = jasmine.createSpyObj<SesionesService>('SesionesService', ['apuntar', 'comprar', 'cambiar', 'deshacer', 'cerrar', 'historial', 'sesion']);
        alCambiar = jasmine.createSpy('alCambiar');
        comercio = jasmine.createSpyObj<ComercioService>('ComercioService', ['poblaciones', 'encargosDe', 'cambios$']);
        comercio.poblaciones.and.resolveTo(crearPoblaciones({ poblaciones: [] }));
        comercio.encargosDe.and.resolveTo([]);
        comercio.cambios$.and.returnValue(EMPTY);
        await TestBed.configureTestingModule({
            imports: [SesionPanelComponent],
            declarations: [TiendaSesionComponent],
            providers: [
                { provide: SesionesService, useValue: sesiones },
                { provide: ArmaService, useValue: { getArmas: () => of([]) } },
                { provide: ArmaduraService, useValue: { getArmaduras: () => of([]) } },
                { provide: EquipoService, useValue: { getMuniciones: () => of([]) } },
                { provide: ConjuroService, useValue: { getConjuros: () => of([BOLA_DE_FUEGO]) } },
                { provide: ComercioService, useValue: comercio },
                { provide: BotinService, useValue: {} },
                { provide: ManualService, useValue: { manualesDeAhora: async () => [{ Id: 39, Nombre: 'Libris Mortis' }] } },
                { provide: MonstruoService, useValue: { getMonstruosIndice: () => of([]) } },
                { provide: TamanoService, useValue: { getTamanos: () => of([]) } },
                {
                    provide: AlineamientoService, useValue: {
                        getAlineamientosBasicosCatalogo: () => of([{ Id: 0, Nombre: 'No aplica' }, { Id: 1, Nombre: 'Legal bueno' },
                            { Id: 7, Nombre: 'Caótico bueno' }]),
                    },
                },
                { provide: DeidadService, useValue: { getDeidades: () => of([{ Id: 9, Nombre: 'Heironeous' }, { Id: 0, Nombre: 'No tener deidad' }]) } },
                { provide: TrucoService, useValue: { getTrucos: () => of(TRUCOS) } },
                { provide: DoteService, useValue: { getDotes: () => of([{ Id: 2138, Nombre: 'Truco adicional', Trucos_extra: 3 }]) } },
            ],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();
    });

    it('lo último que apuntó el máster no se ofrece deshacer a quien juega (`deshacible: false`)', () => {
        crear();
        const eventos = component.actual.eventos;
        eventos[eventos.length - 1].deshacible = false;
        fixture.detectChanges();
        expect(elemento().querySelectorAll('.sesion__evento').length).toBe(eventos.length);
        expect(elemento().querySelector('.sesion__deshacer')).toBeNull();
    });

    it('lo que ha pasado, con la frase de la API tal cual y «Deshacer» solo en el último', () => {
        crear();

        const filas = Array.from(elemento().querySelectorAll('.sesion__evento'));
        expect(filas.map((fila) => limpio(fila.querySelector('.sesion__evento-texto')))).toEqual(
            leerRespuestaSesion(respuestaSesiones('venta')).sesion.eventos.map((evento) => evento.texto));
        expect(filas.map((fila) => !!fila.querySelector('.sesion__deshacer'))).toEqual([false, false, false, false, true]);
        expect(limpio(elemento().querySelector('.sesion__cifras-valor'))).toBe('+1.000 PX · +47 po');
        expect(limpio(elemento().querySelector('.sesion__cifras-saldo'))).toBe('Saldo: 132 po');
    });

    it('«Tesoro», para el máster de una campaña: lo que encuentra él solo; al dejarlo, su sesión se vuelve a leer', async () => {
        crear({ controlaAlineamiento: true });
        expect(boton('Tesoro')).toBeUndefined();
        const pj = ficha();
        pj.IdCampana = 7;
        crear({ pj });
        expect(boton('Tesoro')).toBeUndefined();

        crear({ pj, controlaAlineamiento: true });
        const nombres = component.botones.map(({ id }) => id);
        expect(nombres.indexOf('tesoro')).toBe(nombres.indexOf('objeto') + 1);
        boton('Tesoro')!.click();
        fixture.detectChanges();
        const tesoro = fixture.debugElement.query(By.directive(NuevoTesoroComponent)).componentInstance as NuevoTesoroComponent;
        expect([tesoro.idCampana, tesoro.personaje, tesoro.lugar]).toEqual([7, { id: 129, nombre: 'Prueba guerrero' }, `Prueba guerrero · Sesión ${component.actual.numero}`]);

        const historial = leerHistorial(respuestaSesiones('historial_con_abierta'));
        const { numero } = component.actual;
        sesiones.historial.and.resolveTo({ ...historial, sesiones: [{ ...component.actual, titulo: 'Con su tesoro' }] });
        tesoro.dejado.emit({ idReparto: 41, nombre: '' });
        await estable();
        expect(fixture.debugElement.query(By.directive(NuevoTesoroComponent))).toBeNull();
        expect([component.actual.numero, component.actual.titulo]).toEqual([numero, 'Con su tesoro']);
        expect(component.aviso).toBe('');
        expect(alCambiar).toHaveBeenCalled();
    });

    it('«Alineamiento y expiación», solo para el máster (o el dueño sin campaña): el cambio, la caída y la expiación', async () => {
        crear();
        expect(boton('Alineamiento y expiación')).toBeUndefined();

        crear({ controlaAlineamiento: true });
        const respuesta = leerRespuestaSesion(respuestaSesiones('dinero'));
        sesiones.apuntar.and.resolveTo(respuesta);
        const puerta = TestBed.inject(SubidaNivelPuertaService);
        spyOn(puerta, 'subidaHecha');
        boton('Alineamiento y expiación')!.click();
        await estable();
        expect(component.basicos.map((b) => b.Nombre)).toEqual(['Legal bueno', 'Caótico bueno']);
        expect(component.deidades.map((d) => d.Nombre)).toEqual(['No tener deidad', 'Heironeous']);
        expect(component.motivoNoApuntar).toBe('Elige el alineamiento nuevo, la deidad nueva o los dos.');
        component.idBasico = 7;
        component.alineamientoConcepto = ' liberó al prisionero ';
        await component.apuntar();
        expect(sesiones.apuntar).toHaveBeenCalledWith(129, jasmine.anything(),
            { tipo: 'cambio_alineamiento', idAlineamiento: 7, concepto: 'liberó al prisionero' });
        // Cambia la ficha (el alineamiento y sus ex clases): se vuelve a leer.
        expect(puerta.subidaHecha).toHaveBeenCalledWith(129);

        component.elegirTipo('alineamiento');
        component.elegirModoAlineamiento('expiacion');
        expect(component.motivoNoApuntar).toBe('Elige la clase que recupera.');
        component.alternarClaseAlineamiento(11);
        component.idBasico = 1;
        component.voluntaria = true;
        await component.apuntar();
        expect(sesiones.apuntar.calls.mostRecent().args[2]).toEqual({ tipo: 'expiacion', clases: [11], voluntaria: true, idAlineamiento: 1 });

        component.elegirTipo('alineamiento');
        component.elegirModoAlineamiento('caida');
        component.alternarClaseAlineamiento(11);
        expect(component.motivoNoApuntar).toBe('Di por qué cae: un acto maligno, su código, su juramento…');
        component.motivoCaida = 'un acto maligno';
        await component.apuntar();
        expect(sesiones.apuntar.calls.mostRecent().args[2]).toEqual({ tipo: 'caida', clases: [11], motivo: 'un acto maligno' });
    });

    it('con dotes elevadas, la caída y la expiación pueden llevar solo `dotesElevadas` (contrato, «Las dotes elevadas y la mascota»)', async () => {
        const pj = ficha();
        pj.DotesContextuales = [{ Dote: { Id: 53, Nombre: 'Compañero elevado', Tipos: [{ Id: 9, Nombre: 'Elevada' }] }, Contexto: {} } as any];
        crear({ pj, controlaAlineamiento: true } as any);
        sesiones.apuntar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('dinero')));
        const puerta = TestBed.inject(SubidaNivelPuertaService);
        spyOn(puerta, 'subidaHecha');
        boton('Alineamiento y expiación')!.click();
        await estable();
        component.elegirModoAlineamiento('caida');
        expect(component.tieneDotesElevadas).toBeTrue();
        expect(component.motivoNoApuntar).toBe('Elige la clase que cae (o sus dotes elevadas).');
        component.dotesElevadas = true;
        component.motivoCaida = 'un acto maligno';
        await component.apuntar();
        expect(sesiones.apuntar.calls.mostRecent().args[2]).toEqual({ tipo: 'caida', clases: [], motivo: 'un acto maligno', dotesElevadas: true });
        // Vuelve a leer la ficha: la mascota la pone al día la API.
        expect(puerta.subidaHecha).toHaveBeenCalledWith(129);

        component.elegirTipo('alineamiento');
        component.elegirModoAlineamiento('expiacion');
        expect(component.dotesElevadas).toBeFalse();
        component.dotesElevadas = true;
        await component.apuntar();
        expect(sesiones.apuntar.calls.mostRecent().args[2]).toEqual({ tipo: 'expiacion', clases: [], voluntaria: false, dotesElevadas: true });
    });

    it('la casilla de las dotes elevadas: en la caída, si alguna no está suspendida; en la expiación, si alguna lo está (`Contexto.Suspendida`)', async () => {
        const pj = ficha();
        const elevada = { Dote: { Id: 53, Nombre: 'Compañero elevado', Tipos: [{ Id: 9, Nombre: 'Elevada' }] }, Contexto: { Suspendida: false } } as any;
        pj.DotesContextuales = [elevada];
        crear({ pj, controlaAlineamiento: true } as any);
        boton('Alineamiento y expiación')!.click();
        await estable();
        component.elegirModoAlineamiento('caida');
        expect(component.tieneDotesElevadas).toBeTrue();
        component.elegirModoAlineamiento('expiacion');
        expect(component.tieneDotesElevadas).toBeFalse();
        elevada.Contexto.Suspendida = true;
        expect(component.tieneDotesElevadas).toBeTrue();
        component.elegirModoAlineamiento('caida');
        expect(component.tieneDotesElevadas).toBeFalse();
    });

    it('«Enseñar un truco», solo con compañero: los que puede aprender y por qué no los demás; manda el evento y lee la ficha', async () => {
        crear();
        expect(boton('Enseñar un truco')).toBeUndefined();

        // Gruk (Int 2) sabe Ataca (adicional) y trae Monta (fin, de su monstruo): 3 de 6.
        const pj = ficha();
        pj.Companeros = [{
            Nombre: 'Gruk', Tipo: { Id: 3, Nombre: 'Animal' }, Caracteristicas: { Inteligencia: 2 }, Dotes: [],
            Trucos: [
                { Id: 1, Nombre: 'Ataca', Origen: 'adicional', Orden: 1, Coste: 1, Es_fin: false },
                { Id: 4, Nombre: 'Monta', Origen: 'monstruo', Orden: null, Coste: 3, Es_fin: true },
            ],
        } as any];
        crear({ pj } as any);
        sesiones.apuntar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('dinero')));
        const puerta = TestBed.inject(SubidaNivelPuertaService);
        spyOn(puerta, 'subidaHecha');
        boton('Enseñar un truco')!.click();
        await estable();

        const motivos = (c: SesionPanelComponent) => new Map(c.trucosEnsenables.map((o) => [o.truco.Nombre, o.motivo ?? o.sustituye]));
        expect(motivos(component).get('Ataca')).toBe('Ya lo sabe.');
        expect(motivos(component).get('Busca')).toBeNull();
        // Combate montado sustituye a Monta: 3 - 3 + 6 = 6, le cabe.
        expect(motivos(component).get('Combate montado')).toBe('Sustituye a «Monta».');
        expect(component.notaTrucos).toContain('Ha aprendido 3 de 6');

        const lista = Array.from(elemento().querySelectorAll<HTMLButtonElement>('.sesion__conjuro'));
        const delTruco = (nombre: string) => lista.find((b) => limpio(b.querySelector('span')) === nombre);
        expect(delTruco('Ataca')?.disabled).toBeTrue();
        delTruco('Busca')!.click();
        await estable();
        await component.apuntar();

        expect(sesiones.apuntar).toHaveBeenCalledWith(129, jasmine.anything(), { tipo: 'truco_ensenado', idTruco: 2 });
        expect(puerta.subidaHecha).toHaveBeenCalledWith(129);

        // Con Int 1 le caben 3 y ya lleva Monta: ni Busca ni el fin de Int 2.
        (pj.Companeros[0].Caracteristicas as any)['Inteligencia'] = 1;
        crear({ pj } as any);
        boton('Enseñar un truco')!.click();
        await estable();
        expect(motivos(component).get('Busca')).toBe('Con Inteligencia 1 sabe como mucho 3 trucos, y llevaría 4.');
        expect(motivos(component).get('Combate montado')).toBe('«Combate montado» pide Inteligencia 2, y tiene 1.');

        // Con Truco adicional (Trucos_extra 3, del catálogo de dotes), le caben 6: Busca ya se puede.
        pj.Companeros[0].Dotes = [{ Dote: { Id: 2138, Nombre: 'Truco adicional' }, Contexto: {} } as any];
        crear({ pj } as any);
        boton('Enseñar un truco')!.click();
        await estable();
        expect(motivos(component).get('Busca')).toBeNull();
    });

    it('apunta los PX con la versión de ahora y deja la sesión al día', async () => {
        crear({}, 'experiencia');
        const respuesta = leerRespuestaSesion(respuestaSesiones('dinero'));
        sesiones.apuntar.and.resolveTo(respuesta);
        const version = component.actual.version;

        boton('Experiencia')!.click();
        fixture.detectChanges();
        component.px = 1200;
        component.pxConcepto = ' El guardián de la compuerta ';
        fixture.detectChanges();
        expect(limpio(elemento().querySelector('.sesion__formulario .sesion__nota'))).toBe('Sin penalización por multiclase: suma 1.200 PX.');
        await component.apuntar();
        fixture.detectChanges();

        expect(sesiones.apuntar).toHaveBeenCalledWith(129, jasmine.objectContaining({ numero: 1, version }),
            { tipo: 'experiencia', px: 1200, concepto: 'El guardián de la compuerta' });
        expect(component.actual.version).toBe(respuesta.sesion.version);
        expect(alCambiar).toHaveBeenCalledWith(respuesta);
        expect(component.tipo).toBeNull();
    });

    it('con penalización por multiclase enseña antes lo que sumará, como la API', () => {
        crear();
        fixture.componentRef.setInput('pj', ficha(20));
        component.elegirTipo('experiencia');
        component.px = 1200;
        fixture.detectChanges();

        expect(limpio(elemento().querySelector('.sesion__formulario .sesion__nota'))).toBe('Con −20 % por multiclase: 960 PX.');
    });

    it('con 409 sesion_desactualizada vuelve a cargar la sesión y lo dice', async () => {
        crear();
        sesiones.apuntar.and.rejectWith(new ProfileApiError('La sesión ha cambiado…', 'sesion_desactualizada', 409, 'version'));
        const historial = leerHistorial(respuestaSesiones('historial_con_abierta'));
        historial.sesiones = historial.sesiones.map((sesion) => sesion.numero === 1 ? { ...sesion, estado: 'abierta' } : sesion);
        sesiones.historial.and.resolveTo(historial);

        component.elegirTipo('dinero');
        component.po = 5;
        await component.apuntar();
        fixture.detectChanges();

        expect(sesiones.historial).toHaveBeenCalledWith(129);
        expect(component.actual.version).toBe(historial.sesiones[1].version);
        expect(limpio(elemento().querySelector('.sesion__aviso'))).toContain('Otra persona ha apuntado algo en esta sesión');
        expect(component.tipo).toBe('dinero');
    });

    it('apunta lo que pierde; lo que se está mejorando no se puede perder', async () => {
        crear();
        sesiones.apuntar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('nota')));

        component.elegirTipo('usar');
        component.elegirUsarModo('pierde');
        const [daga] = component.pj.Equipo!;
        component.pj.Equipo = [daga, { ...daga, id: 34, encargo: { id: 9, nombre: 'Daga +1', quien: 'poblacion', lugar: 'Vado Hondo', diaEntrega: 9 } }];
        expect(component.piezas.map((pieza) => pieza.id)).toEqual([33]);
        component.idPieza = 33;
        component.cantidad = 3;
        expect(component.motivoNoApuntar).toBe('La cantidad va de 1 a 2.');
        component.cantidad = 2;
        component.perdidaConcepto = 'se rompieron';
        await component.apuntar();
        expect(sesiones.apuntar.calls.mostRecent().args[2]).toEqual({ tipo: 'objeto_perdido', idPersonajeEquipo: 33, cantidad: 2, concepto: 'se rompieron' });
    });

    it('usa las cargas de una varita, las unidades de una poción y un tomo con lo que pide', async () => {
        crear();
        sesiones.apuntar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('nota')));
        const daga = component.pj!.Equipo![0];
        component.pj!.Equipo = [daga,
            { ...daga, id: 41, nombre: 'Varita', conjuro: { id: 7, nombre: 'Bola de fuego' }, cantidad: 1, consumo: { como: 'cargas', cargas: 12, condicion: null } },
            { ...daga, id: 42, nombre: 'Draco mysterii', cantidad: 1, consumo: { como: 'efecto', cargas: null, condicion: 'si es hechicero' } },
            { ...daga, id: 43, nombre: 'Poción', cantidad: 3, consumo: { como: 'unidad', cargas: null, condicion: null } }];
        const apuntado = () => sesiones.apuntar.calls.mostRecent().args[2];

        component.elegirTipo('usar');
        component.elegirUsarModo('pierde');
        component.idPieza = 33;
        component.elegirUsarModo('usa');
        expect(component.piezas.map((p) => p.nombre)).toEqual(['Varita', 'Draco mysterii', 'Poción']);
        expect(component.idPieza).toBeNull();
        component.idPieza = 41;
        component.cantidad = 13;
        expect(component.motivoNoApuntar).toBe('La cantidad va de 1 a 12.');
        component.cantidad = 2;
        fixture.detectChanges();
        expect((fixture.nativeElement as HTMLElement).textContent).toContain('Le quedan 12 cargas.');
        expect((fixture.nativeElement as HTMLElement).querySelector('select[name=pieza]')!.textContent).toContain('Varita (Bola de fuego)');
        await component.apuntar();
        expect(apuntado()).toEqual({ tipo: 'objeto_consumido', idPersonajeEquipo: 41, cantidad: 2 });

        component.elegirTipo('usar');
        component.elegirUsarModo('usa');
        component.idPieza = 42;
        component.cumpleCondicion = true;
        fixture.detectChanges();
        expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cumple lo que pide: si es hechicero');
        await component.apuntar();
        expect(apuntado()).toEqual({ tipo: 'objeto_consumido', idPersonajeEquipo: 42, cantidad: 1, cumpleCondicion: true });

        component.elegirTipo('usar');
        component.elegirUsarModo('usa');
        component.idPieza = 43;
        component.cantidad = 3;
        await component.apuntar();
        expect(apuntado()).toEqual({ tipo: 'objeto_consumido', idPersonajeEquipo: 43, cantidad: 3 });
    });

    it('no deja gastar más dinero del saldo ni más PX de los que tiene por encima de su nivel', () => {
        crear();
        component.elegirTipo('dinero');
        component.poModo = 'gasta';
        component.po = 500;
        expect(component.motivoNoApuntar).toBe('No le llega: tiene 132 po.');
        component.po = 2.555;
        expect(component.motivoNoApuntar).toBe('Pon la cantidad en po (con dos decimales como mucho).');

        component.elegirTipo('experiencia');
        component.pxModo = 'gasta';
        component.px = 2000;
        expect(component.motivoNoApuntar).toBe('No puede gastar tantos PX sin bajar de su nivel.');
    });

    it('«Comprar, vender o encargar», sin campaña, abre la tienda con el saldo y compra sin dinero inicial', async () => {
        crear();
        sesiones.comprar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('compra')));

        boton('Comprar, vender o encargar')!.click();
        await estable();
        const tienda = fixture.debugElement.query(By.directive(TiendaSesionComponent)).componentInstance as TiendaSesionComponent;
        expect(tienda.modo).toBe('compra');
        expect(tienda.regla.sugerido).toBe(132);
        expect(tienda.titulo).toBe('Sesión 1: comprar, vender o encargar');
        // Sin campaña (`politicaCompra: null`), todo.
        expect(tienda.politica).toEqual({ ...POLITICA_TIENDA_LIBRE, manuales: null });
        expect(tienda.soloOficial).toBeFalse();
        // Con su escuela y sus descriptores: de ellos dependen las gemas que se ofrecen para una varita.
        expect(tienda.conjuros).toEqual([BOLA_DE_FUEGO]);

        tienda.confirmar.emit({ dineroInicial: 132, piezas: [{ tipo: 'arma', id: 5, cantidad: 2, equipado: false }] });
        await estable();

        expect(sesiones.comprar).toHaveBeenCalledWith(129, jasmine.objectContaining({ numero: 1 }), {
            piezas: [{ tipo: 'arma', id: 5, cantidad: 2, equipado: false }],
        });
        expect(fixture.debugElement.query(By.directive(TiendaSesionComponent))).toBeNull();
    });

    it('si la compra no vale, la tienda se queda abierta con el error en su pieza', async () => {
        crear();
        sesiones.comprar.and.rejectWith(new ProfileApiError('Esta campaña no deja comprar objetos mágicos.', 'objeto_magico_no_permitido', 400, 'piezas[0]'));

        component.elegirTipo('comprar');
        await estable();
        const tienda = fixture.debugElement.query(By.directive(TiendaSesionComponent)).componentInstance as TiendaSesionComponent;
        tienda.confirmar.emit({ dineroInicial: 0, piezas: [{ tipo: 'objeto', id: 1 }] });
        await estable();

        expect(tienda.error).toBe('Esta campaña no deja comprar objetos mágicos.');
        expect(tienda.piezaConError).toBe(0);
        expect(tienda.guardando).toBeFalse();
    });

    describe('con la política de compra de su campaña (`politicaCompra` de la ficha)', () => {
        const estricta = {
            permitirHomebrewGeneral: false, maxFuentesHomebrewGeneralesPorPersonaje: 0, permitirObjetosMagicos: false,
            permitirObjetosAMedida: false, precioMaximoPorObjeto: 500, permitirCopiarConjuros: false,
        };
        const mago = { Id: 6, Nombre: 'Explorador', Conjuros: { Libro: true } } as any;
        const tiendaAbierta = () => fixture.debugElement.query(By.directive(TiendaSesionComponent))?.componentInstance as TiendaSesionComponent | undefined;

        it('la compra no ofrece lo que la campaña no deja, como la tienda de la creación; el botín solo filtra lo homebrew', async () => {
            crear({ pj: ficha(0, { idCampana: 2, politicaCompra: estricta }) });
            expect(component.pj.IdCampana).toBe(2);

            component.elegirTipo('comprar');
            await estable();
            expect(tiendaAbierta()!.politica).toEqual({ objetosMagicos: false, aMedida: false, precioMaximo: 500, copiarConjuros: false, manuales: null });
            expect(tiendaAbierta()!.soloOficial).toBeTrue();
            tiendaAbierta()!.cancelar.emit();
            await estable();

            // El botín o regalo no se compra: la API no mira ahí los límites de la tienda, solo lo homebrew y los manuales.
            component.elegirTipo('objeto');
            await component.apuntar();
            await estable();
            expect(tiendaAbierta()!.modo).toBe('botin');
            expect(tiendaAbierta()!.politica).toEqual({ ...POLITICA_TIENDA_LIBRE, manuales: null });
            expect(tiendaAbierta()!.soloOficial).toBeTrue();
        });

        it('un PNJ del máster compra sin la política de su campaña: la ficha trae la campaña y `politicaCompra` null', async () => {
            // Propietario, 2026-11-12: como en la tienda de la creación, que no aplica la política a un PNJ.
            crear({ pj: ficha(0, { idCampana: 2, politicaCompra: null }), clases: [mago] });
            expect(component.pj.IdCampana).toBe(2);
            expect(boton('Conjuro al libro')).toBeDefined();

            component.elegirTipo('comprar');
            await estable();
            expect(tiendaAbierta()!.politica).toEqual({ ...POLITICA_TIENDA_LIBRE, manuales: null });
            expect(tiendaAbierta()!.soloOficial).toBeFalse();
        });

        it('con los manuales limitados, la compra, el botín, el libro y los trucos salen de los suyos y de los que ya usa; su máster ve marcado lo demás', async () => {
            const politicaCompra = { permitirCopiarConjuros: true, manualesAdmitidos: [54], manualesQueUsa: [9] };
            const conjuros = [
                { Id: 1, Nombre: 'Luz de las hadas', Oficial: true, Manual: 'Manual del jugador, Página: 1', Nivel_clase: [{ Id_clase: 6, Nivel: 1 }] },
                { Id: 2, Nombre: 'Luz de tumba', Oficial: true, Manual: 'Libris Mortis, Página: 65', Nivel_clase: [{ Id_clase: 6, Nivel: 1 }] },
            ];
            for (const master of [false, true]) {
                crear({ pj: ficha(0, { idCampana: 2, politicaCompra }), clases: [mago], controlaAlineamiento: master });
                await estable();
                expect([54, 9, 39].map((Id) => component.manuales!.ofrece({ Manual: { Id } }))).toEqual([true, true, master]);

                (component as any).conjurosCatalogo = conjuros;
                component.elegirTipo('libro');
                component.busquedaConjuro = 'luz';
                fixture.detectChanges();
                expect(component.conjurosDelLibro.map((item) => item.conjuro.Id)).toEqual(master ? [1, 2] : [1]);
                expect(limpio(elemento().querySelector('.sesion__conjuros')).includes('Manual no admitido')).toBe(master);

                component.elegirTipo('comprar');
                await estable();
                expect(tiendaAbierta()!.politica.manuales).toBe(component.manuales);
                tiendaAbierta()!.cancelar.emit();
                await estable();
                component.elegirTipo('objeto');
                await component.apuntar();
                await estable();
                expect(tiendaAbierta()!.politica.manuales).toBe(component.manuales);
                fixture.destroy();
            }
        });

        it('«Conjuro al libro» sale solo si la campaña deja copiar conjuros, y sin homebrew ofrece solo los oficiales', () => {
            crear({ pj: ficha(0, { idCampana: 2, politicaCompra: estricta }), clases: [mago] });
            expect(boton('Conjuro al libro')).toBeUndefined();

            crear({ pj: ficha(0, { idCampana: 2, politicaCompra: { ...estricta, permitirCopiarConjuros: true } }), clases: [mago] });
            expect(boton('Conjuro al libro')).toBeDefined();
            (component as any).conjurosCatalogo = [
                { Id: 1, Nombre: 'Luz de las hadas', Oficial: true, Nivel_clase: [{ Id_clase: 6, Nivel: 1 }] },
                { Id: 2, Nombre: 'Luz casera', Oficial: false, Nivel_clase: [{ Id_clase: 6, Nivel: 1 }] },
            ];
            component.elegirTipo('libro');
            component.busquedaConjuro = 'luz';
            expect(component.conjurosDelLibro.map((item) => item.conjuro.Nombre)).toEqual(['Luz de las hadas']);

            // Sin campaña, también los homebrew.
            crear({ clases: [mago] });
            (component as any).conjurosCatalogo = [
                { Id: 1, Nombre: 'Luz de las hadas', Oficial: true, Nivel_clase: [{ Id_clase: 6, Nivel: 1 }] },
                { Id: 2, Nombre: 'Luz casera', Oficial: false, Nivel_clase: [{ Id_clase: 6, Nivel: 1 }] },
            ];
            component.elegirTipo('libro');
            component.busquedaConjuro = 'luz';
            expect(component.conjurosDelLibro.map((item) => item.conjuro.Nombre)).toEqual(['Luz casera', 'Luz de las hadas']);
        });

        it('«Conjuro al libro» no ofrece los que no puede elegir por quién es (tanda 10): un santificado, a un maligno', () => {
            // C14 del lote 1 de los manuales: la API los rechaza con `400 conjuro_actitud_prohibida`.
            const maligno = 5; // la actitud Maligno de `src/testing/alineamientos-basicos.ts`
            const catalogo = [
                { Id: 1, Nombre: 'Luz de las hadas', Oficial: true, Nivel_clase: [{ Id_clase: 6, Nivel: 1 }] },
                { Id: 3, Nombre: 'Luz sagrada', Oficial: true, Nivel_clase: [{ Id_clase: 6, Nivel: 1 }],
                  Listas_comunes: [{ Id: 4, Nombre: 'Santificado', Actitudes_prohibidas: [{ Id: maligno, Nombre: 'Maligno' }] }] },
            ];
            crear({ clases: [mago] });
            (component as any).conjurosCatalogo = catalogo;
            component.elegirTipo('libro');
            component.busquedaConjuro = 'luz';
            expect(component.conjurosDelLibro.map((item) => item.conjuro.Nombre)).toEqual(['Luz de las hadas', 'Luz sagrada']);

            crear({ pj: Object.assign(ficha(), { Alineamiento: 'Neutral maligno' }), clases: [mago] });
            (component as any).conjurosCatalogo = catalogo;
            component.elegirTipo('libro');
            component.busquedaConjuro = 'luz';
            expect(component.conjurosDelLibro.map((item) => item.conjuro.Nombre)).toEqual(['Luz de las hadas']);
        });
    });

    describe('«Conjuro épico» (API 1.107.0)', () => {
        const conjurosEpicos = (falta: 'rangos' | 'conjuros' = 'rangos') => ({
            espacios: { arcano: 3, divino: 0 },
            porSaber: [
                { saber: { id: 41, nombre: 'Arcano' }, tipo: 'arcano', rangos: 30, espacios: 3, falta: null },
                { saber: { id: 47, nombre: 'Religión' }, tipo: 'divino', rangos: 0, espacios: 0, falta },
            ],
            conjuros: [{ id: 9001, nombre: 'Ruina', divino: false, cd: 27, costePx: 2000, retrocesoD6: 10, ritual: { lanzadores: 1, nivel: 9 } }],
        });
        const epico = (Id: number, Nombre: string, Po: number, Px: number, Solo_divino = false) =>
            ({ Id, Nombre, Oficial: true, Epico: { Cd: 27, Desarrollo: { Po, Dias: 5, Px }, Retroceso_d6: 0, Ritual: null, Solo_divino, Partes: [] } });
        const CATALOGO = [BOLA_DE_FUEGO, epico(9001, 'Ruina', 10, 1), epico(9002, 'Peripecia', 10, 1), epico(9003, 'Carísimo', 99999999, 1),
            epico(9004, 'Agotador', 10, 99999999), epico(9005, 'Milagro', 10, 1, true)];
        function abrir(pj: Personaje, cambios: Partial<SesionPanelComponent> = {}): void {
            crear({ pj, ...cambios });
            (component as any).conjurosCatalogo = CATALOGO;
            boton('Conjuro épico')!.click();
            fixture.detectChanges();
        }
        const elegir = (nombre: string) => {
            Array.from(elemento().querySelectorAll<HTMLButtonElement>('.sesion__conjuro')).find((b) => limpio(b).startsWith(nombre))!.click();
            fixture.detectChanges();
        };
        const nombres = () => component.conjurosEpicos.map((conjuro) => conjuro.Nombre);

        it('sin la dote no sale; con ella, los que le faltan, con lo que cuestan antes de apuntarlo', async () => {
            crear();
            expect(boton('Conjuro épico')).toBeUndefined();

            abrir(ficha(0, { conjurosEpicos: conjurosEpicos() }));
            // Ni los normales, ni el que ya tiene, ni el que solo es divino.
            expect(nombres()).toEqual(['Agotador', 'Carísimo', 'Peripecia']);
            expect(elemento().querySelector('[aria-label="Con qué magia"]')).toBeNull();
            expect(elemento().querySelector('[name="epicoSinCoste"]')).toBeNull();

            elegir('Carísimo');
            expect(component.motivoNoApuntar).toContain('No le llega el dinero');
            elegir('Agotador');
            expect(component.motivoNoApuntar).toContain('No le llegan los PX');
            elegir('Peripecia');
            expect(component.motivoNoApuntar).toBeNull();
            expect(limpio(elemento())).toContain('Peripecia: gasta 10 po, 1 PX y 5 días.');
            sesiones.apuntar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('venta')));
            await component.apuntar();
            expect(sesiones.apuntar.calls.mostRecent().args[2]).toEqual({ tipo: 'conjuro_epico_desarrollado', idConjuro: 9002, divino: false });
        });

        it('con las dos magias se elige con cuál, y el máster puede no cobrarlo', async () => {
            abrir(ficha(0, { conjurosEpicos: conjurosEpicos('conjuros') }), { controlaAlineamiento: true });
            expect(nombres()).not.toContain('Milagro');
            boton('Divino')!.click();
            fixture.detectChanges();
            elegir('Milagro');
            component.elegirTipoEpico('arcano');
            expect(component.epicoElegido).toBeNull();
            component.elegirTipoEpico('divino');
            fixture.detectChanges();
            elegir('Carísimo');
            component.epicoSinCoste = true;
            expect(component.motivoNoApuntar).toBeNull();
            sesiones.apuntar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('venta')));
            await component.apuntar();
            expect(sesiones.apuntar.calls.mostRecent().args[2]).toEqual({ tipo: 'conjuro_epico_desarrollado', idConjuro: 9003, divino: true, sinCoste: true });
        });
    });

    it('el botín: un evento por pieza, cada uno con la versión de la respuesta anterior', async () => {
        crear();
        const primera = leerRespuestaSesion(respuestaSesiones('botin'));
        const segunda = leerRespuestaSesion(respuestaSesiones('venta'));
        sesiones.apuntar.and.returnValues(Promise.resolve(primera), Promise.resolve(segunda));

        component.elegirTipo('objeto');
        component.origenObjeto = 'regalo';
        await component.apuntar();
        await estable();
        const tienda = fixture.debugElement.query(By.directive(TiendaSesionComponent)).componentInstance as TiendaSesionComponent;
        expect(tienda.modo).toBe('botin');
        tienda.confirmar.emit({ dineroInicial: 0, piezas: [{ tipo: 'arma', id: 5 }, { tipo: 'arma', id: 30 }] });
        await estable();

        const llamadas = sesiones.apuntar.calls.all().map((llamada) => [llamada.args[1].version, llamada.args[2]]);
        expect(llamadas).toEqual([
            [leerRespuestaSesion(respuestaSesiones('venta')).sesion.version, { tipo: 'objeto_obtenido', origen: 'regalo', pieza: { tipo: 'arma', id: 5 } }],
            [primera.sesion.version, { tipo: 'objeto_obtenido', origen: 'regalo', pieza: { tipo: 'arma', id: 30 } }],
        ]);
        expect(fixture.debugElement.query(By.directive(TiendaSesionComponent))).toBeNull();
    });

    it('lo de cada escena: a la vista lo último, que se deshace; lo demás, con «Ver todo»', async () => {
        const { sesion } = leerRespuestaSesion(respuestaSesiones('venta'));
        const de = (id: number, tipo: 'estado' | 'descanso', texto: string, deshacible = false) => ({ ...sesion.eventos[0], id, tipo, texto, deshacible });
        sesion.eventos = [...sesion.eventos.map((e) => ({ ...e, deshacible: false })), de(91, 'estado', 'PG 38 → 21'), de(92, 'descanso', 'descansó una noche'), de(93, 'estado', 'PG 30 → 12', true)];
        crear({ sesion });
        const frases = () => Array.from(elemento().querySelectorAll('.sesion__evento-texto')).map(limpio);
        expect(frases().slice(-2)).toEqual([sesion.eventos.at(-4)!.texto, 'PG 30 → 12']);
        expect(limpio(elemento().querySelector('.sesion__evento:last-child .sesion__evento-tipo'))).toBe('Estado');
        boton('Ver todo (2 más)')!.click();
        fixture.detectChanges();
        expect(frases()).toEqual(sesion.eventos.map((e) => e.texto));
        expect(boton('Ver menos')).toBeTruthy();

        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        sesiones.deshacer.and.resolveTo(leerRespuestaSesion(respuestaSesiones('venta')));
        const hecha = spyOn(TestBed.inject(SubidaNivelPuertaService), 'subidaHecha');
        boton('Deshacer')!.click();
        await estable();
        expect(hecha).toHaveBeenCalledOnceWith(129);
        expect(boton('Ver menos')).toBeUndefined();
    });

    it('deshacer un cuerpo nuevo, un nivel perdido o una plantilla que se fue vuelve a leer la ficha', async () => {
        crear();
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        sesiones.deshacer.and.resolveTo(leerRespuestaSesion(respuestaSesiones('botin')));
        const hecha = spyOn(TestBed.inject(SubidaNivelPuertaService), 'subidaHecha');
        for (const tipo of ['cuerpo_nuevo', 'nivel_perdido', 'plantilla_perdida', 'estado', 'descanso', 'de_otra_version', 'nota'] as const)
            await component.deshacer({ tipo, texto: '', deshacible: true } as any);
        expect(hecha.calls.count()).toBe(6);
    });

    it('«Deshacer» y «Cerrar la sesión», tras confirmarlo', async () => {
        crear();
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        const salir = jasmine.createSpy('alSalir');
        fixture.componentRef.setInput('alSalir', salir);
        sesiones.deshacer.and.resolveTo(leerRespuestaSesion(respuestaSesiones('botin')));
        sesiones.cerrar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('cerrar')));

        boton('Deshacer')!.click();
        await estable();
        expect(sesiones.deshacer).toHaveBeenCalledWith(129, jasmine.objectContaining({ numero: 1 }));

        await component.cerrarSesion();
        expect(sesiones.cerrar).toHaveBeenCalled();
        expect(salir).toHaveBeenCalled();
    });

    it('«Su mascota»: perder la que tiene u obtener otra abren su pestaña; a la que murió se le devuelve la vida con su evento', async () => {
        const pj = ficha();
        pj.Familiares = [{ Nombre: 'Mur' } as any];
        pj.Companeros = [];
        crear({ pj } as any);
        sesiones.sesion.and.resolveTo({
            sesion: component.actual, ficha: null, entrada: null, nivelesPerdidos: [],
            mascotasPerdidas: [{ idEvento: 8, mascota: 'companero', nombre: 'Gruk', idMonstruo: 3, idPlantilla: 0, causa: 'muerte', revivible: true, esperaReemplazo: null }],
        });
        sesiones.apuntar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('dinero')));
        const puerta = TestBed.inject(SubidaNivelPuertaService);
        spyOn(puerta, 'solicitarMascota');
        boton('Su mascota')!.click();
        await estable();

        boton('Abandonar o perder a Mur')!.click();
        expect(puerta.solicitarMascota).toHaveBeenCalledWith(129, 'perder', 'familiar');

        expect(component.mascotasRevivibles.map((m) => m.nombre)).toEqual(['Gruk']);
        component.elegirRevivir('companero');
        component.mascotaConcepto = 'Revivir a los muertos';
        await component.apuntar();
        expect(sesiones.apuntar).toHaveBeenCalledWith(129, jasmine.anything(), { tipo: 'mascota_revivida', mascota: 'companero', concepto: 'Revivir a los muertos' });
    });

    it('«Su mascota»: la montura se libera; su espera se apunta como pasada y revivirla pide el plazo (tanda 8k)', async () => {
        const pj = ficha();
        pj.Familiares = [];
        pj.Companeros = [];
        pj.Montura = { nombre: 'Brisa', idMonstruo: 5, idPlantilla: 0 } as any;
        crear({ pj } as any);
        sesiones.sesion.and.resolveTo({
            sesion: component.actual, ficha: null, entrada: null, nivelesPerdidos: [],
            mascotasPerdidas: [
                { idEvento: 9, mascota: 'familiar', nombre: 'Mur', idMonstruo: 3, idPlantilla: 0, causa: 'abandono', revivible: false,
                    esperaReemplazo: 'un año y un día', esperaHastaNivel: [], penalizacion: null },
                { idEvento: 10, mascota: 'companero', nombre: 'Trueno', idMonstruo: 4, idPlantilla: 0, causa: 'muerte', revivible: true,
                    esperaReemplazo: '30 días', esperaHastaNivel: ['paladín'], penalizacion: -1 },
            ],
        });
        sesiones.apuntar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('dinero')));
        const puerta = TestBed.inject(SubidaNivelPuertaService);
        spyOn(puerta, 'solicitarMascota');
        boton('Su mascota')!.click();
        await estable();

        boton('Liberar o perder a Brisa')!.click();
        expect(puerta.solicitarMascota).toHaveBeenCalledWith(129, 'perder', 'montura');
        expect(component.mascotasConEspera.map((m) => m.nombre)).toEqual(['Mur', 'Trueno']);
        expect(component.textoDelPlazo(component.mascotasConEspera[1])).toBe('Ya puede tener otro y deja el −1 a sus tiradas de ataque y de daño con armas');

        component.elegirPlazo('familiar');
        await component.apuntar();
        expect(sesiones.apuntar).toHaveBeenCalledWith(129, jasmine.anything(), { tipo: 'mascota_plazo_cumplido', mascota: 'familiar' });

        // Apuntado, el formulario se cierra: se vuelve a abrir para devolverle la vida a la otra.
        boton('Su mascota')!.click();
        await estable();
        component.elegirRevivir('companero');
        expect(component.revivirPidePlazo).toBeTrue();
        expect(component.textoDelPlazoAlRevivir).toBe('Ya pasó el plazo (30 días o su siguiente nivel de paladín)');
        expect(component.motivoNoApuntar).toBe('Confirma que ya pasó el plazo para devolverle la vida.');
        component.mascotaPlazoCumplido = true;
        await component.apuntar();
        expect(sesiones.apuntar).toHaveBeenCalledWith(129, jasmine.anything(), { tipo: 'mascota_revivida', mascota: 'companero', plazoCumplido: true });
    });

    it('el −1 de la montura sigue los 30 días aunque ya tenga otra: se apunta el plazo, que solo acaba el −1 (E2 de la 8k)', async () => {
        const pj = ficha();
        pj.Familiares = [];
        pj.Companeros = [];
        pj.Montura = { nombre: 'Brisa', idMonstruo: 5, idPlantilla: 0 } as any;
        pj.Penalizaciones_mascota = [{ mascota: 'montura', nombre: 'Trueno', valor: -1, espera: '30 días' }];
        crear({ pj } as any);
        sesiones.sesion.and.resolveTo({
            sesion: component.actual, ficha: null, entrada: null, nivelesPerdidos: [],
            mascotasPerdidas: [
                { idEvento: 11, mascota: 'montura', nombre: 'Trueno', idMonstruo: 4, idPlantilla: 0, causa: 'muerte', revivible: false,
                    esperaReemplazo: null, esperaHastaNivel: ['paladín'], penalizacion: -1 },
            ],
        });
        sesiones.apuntar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('dinero')));
        boton('Su mascota')!.click();
        await estable();

        const [trueno] = component.mascotasConEspera;
        expect(trueno.nombre).toBe('Trueno');
        expect(component.plazoDe(trueno)).toBe('30 días');
        expect(component.textoDelPlazo(trueno)).toBe('Deja el −1 a sus tiradas de ataque y de daño con armas');
        expect(limpio(elemento().querySelector('.sesion__conjuros .sesion__conjuro span'))).toBe('Ya pasó el plazo (30 días) desde que perdió a Trueno');
        component.elegirPlazo('montura');
        await component.apuntar();
        expect(sesiones.apuntar).toHaveBeenCalledWith(129, jasmine.anything(), { tipo: 'mascota_plazo_cumplido', mascota: 'montura' });
    });

    it('con PX para subir, el aviso y su botón piden la subida por la puerta', () => {
        crear();
        const puerta = TestBed.inject(SubidaNivelPuertaService);
        spyOn(puerta, 'solicitar');

        expect(limpio(elemento().querySelector('.sesion__subida span'))).toBe('Con 1.000 PX puede subir a nivel 2.');
        boton('Subir a nivel 2')!.click();

        expect(puerta.solicitar).toHaveBeenCalledWith(129, 'subida');
    });

    describe('el avance de edad (dragones, tanda 6; contrato: «El avance de edad»)', () => {
        const categoriaEdad = (pendiente: boolean) => ({
            idPasoEdad: 3239, edad: 3, categoria: { Id: 1, Nombre: 'Cría' }, orden: 1, dgs: 10, ajusteNivel: 4, jugable: true, vd: 4,
            nivelDeDragon: { pendiente, idPasoEdad: 3240, edad: 5, categoria: { Id: 1, Nombre: 'Cría' }, orden: 1, dgs: 10, dgsNuevos: 0,
                dado: 12, ajusteNivel: 5, jugable: true, vd: 4, cambiaDeCategoria: false },
        });

        it('«Cumpleaños», solo para quien lleva el tiempo de la partida y en una raza por edades: su edad nueva y su concepto', async () => {
            crear({ pj: ficha(0, { edad: 3, categoriaEdad: categoriaEdad(false) }) });
            expect(boton('Cumpleaños')).toBeUndefined();
            crear({ pj: ficha(0, { edad: 3, categoriaEdad: categoriaEdad(false) }), controlaAlineamiento: true });
            boton('Cumpleaños')!.click();
            fixture.detectChanges();
            expect(component.edadNueva).toBe(4);
            expect(limpio(elemento().querySelector('.sesion__formulario .sesion__nota')))
                .toBe('Tiene 3 años. A los 5 su siguiente nivel será de dragón (cría, 10 DG, ajuste +5).');
            component.edadNueva = 3;
            expect(component.motivoNoApuntar).toBe('Pon su edad nueva en años, más de 3.');
            component.edadNueva = 5;
            component.edadConcepto = ' Pasan dos inviernos ';
            sesiones.apuntar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('dinero')));
            const puerta = TestBed.inject(SubidaNivelPuertaService);
            spyOn(puerta, 'subidaHecha');
            await component.apuntar();
            expect(sesiones.apuntar).toHaveBeenCalledWith(129, jasmine.anything(), { tipo: 'cumpleanos', edad: 5, concepto: 'Pasan dos inviernos' });
            // Cambia la ficha (su edad y, quizá, su nivel de dragón): se vuelve a leer.
            expect(puerta.subidaHecha).toHaveBeenCalledWith(129);
        });

        it('sin una raza por edades, no hay cumpleaños', () => {
            crear({ controlaAlineamiento: true });
            expect(boton('Cumpleaños')).toBeUndefined();
        });

        it('con su nivel de dragón pendiente, el aviso lo dice y su botón abre «Nivel de dragón»', () => {
            crear({ pj: ficha(0, { edad: 5, categoriaEdad: categoriaEdad(true), experiencia: respuestaSesiones<any>('venta').experiencia }) });
            const puerta = TestBed.inject(SubidaNivelPuertaService);
            spyOn(puerta, 'solicitar');
            expect(limpio(elemento().querySelector('.sesion__subida span'))).toBe('Ha cumplido 5 años: su nivel 2 es de dragón (cría, 10 DG, ajuste +5).');
            boton('Nivel de dragón')!.click();
            expect(puerta.solicitar).toHaveBeenCalledWith(129, 'dragon');
        });
    });

    it('sin `puedeApuntar`, solo se lee: ni tipos, ni deshacer, ni cerrar, ni subida', () => {
        crear({ puedeApuntar: false, veNotas: false } as any);

        expect(elemento().querySelector('.sesion__tipos')).toBeNull();
        expect(elemento().querySelector('.sesion__deshacer')).toBeNull();
        expect(boton('Cerrar la sesión')).toBeUndefined();
        expect(elemento().querySelector('.sesion__subida')).toBeNull();
        expect(elemento().querySelector('textarea')).toBeNull();
        expect(limpio(elemento().querySelector('.sesion__titulo'))).toBe('El camino de Zorvintal');
    });

    it('guarda el título y la fecha al cambiarlos, y no deja el título vacío', async () => {
        crear();
        sesiones.cambiar.and.resolveTo(leerRespuestaSesion(respuestaSesiones('cambiar')) as RespuestaSesion);

        component.fecha = '2026-11-12';
        await component.guardarCabecera('fecha');
        expect(sesiones.cambiar).toHaveBeenCalledWith(129, jasmine.objectContaining({ numero: 1 }), { fechaJuego: '2026-11-12' });

        component.titulo = '   ';
        await component.guardarCabecera('titulo');
        expect(component.error).toBe('El título no puede quedar vacío.');
        expect(component.titulo).toBe(component.actual.titulo);
    });
});
