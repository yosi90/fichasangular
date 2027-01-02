import { EventEmitter } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CatalogoTiendaService } from 'src/app/services/catalogo-tienda.service';
import { leerCambiosPendientes, SesionesService } from 'src/app/services/sesiones.service';
import { SolicitudDeSesion, SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { ArticuloTienda, nuevaPieza, PiezaTienda } from 'src/app/services/utils/tienda-equipo';
import Swal from 'sweetalert2';
import { CambiosPendientesComponent } from './cambios-pendientes.component';

const LOBO = { id: 9, nombre: 'Licántropo (lobo) [Infectado]' };
const deLaApi = (mas: Record<string, unknown> = {}) => ({
    idCambio: 1, id: 'e1:ana:licantropia', que: 'adquiere_plantilla', plantilla: LOBO, estado: 'listo', texto: 'Ana ya es licántropo.', causa: 'Hombre-lobo',
    seEvita: [{ con: ['belladona'], texto: 'Belladona fresca.', quedanSegundos: 10 }], ...mas,
});

describe('CambiosPendientesComponent', () => {
    let fixture: ComponentFixture<CambiosPendientesComponent>;
    let sesiones: jasmine.SpyObj<SesionesService>;
    let puerta: SubidaNivelPuertaService;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const boton = (texto: string): HTMLButtonElement | undefined =>
        Array.from(elemento().querySelectorAll('button')).find((b) => `${b.textContent}`.includes(texto));
    const pintar = async (): Promise<void> => {
        await fixture.whenStable();
        fixture.detectChanges();
    };

    async function crear(cambios: unknown[], entradas: Record<string, unknown> = { version: 'aa' }): Promise<void> {
        sesiones = jasmine.createSpyObj<SesionesService>('SesionesService', ['cambiosPendientes', 'descartarCambioPendiente', 'perderPlantilla', 'subirCaracteristica', 'volverALaVida', 'conjurosQueDevuelvenLaVida', 'restablecerNivel', 'recibirObjeto']);
        sesiones.cambiosPendientes.and.resolveTo(leerCambiosPendientes({ cambios }));
        sesiones.descartarCambioPendiente.and.resolveTo([]);
        sesiones.conjurosQueDevuelvenLaVida.and.resolveTo([{ id: 70, nombre: 'Reencarnar', pierdeNivel: true, cuerpo: { idTipoDeLaTabla: 1, tabla: [] } }]);
        sesiones.perderPlantilla.and.resolveTo([]);
        puerta = new SubidaNivelPuertaService();
        await TestBed.configureTestingModule({
            imports: [CambiosPendientesComponent],
            providers: [{ provide: SesionesService, useValue: sesiones }, { provide: SubidaNivelPuertaService, useValue: puerta },
                { provide: CatalogoTiendaService, useValue: { articulos: async () => [], conjuros: async () => [] } }],
        }).compileComponents();
        fixture = TestBed.createComponent(CambiosPendientesComponent);
        for (const [clave, valor] of Object.entries({ idPersonaje: 5, ...entradas }))
            fixture.componentRef.setInput(clave, valor);
        fixture.detectChanges();
        await pintar();
    }

    it('lo que incuba dice cómo se evita y no se acepta todavía', async () => {
        await crear([deLaApi({ estado: 'incuba' })]);
        expect(elemento().textContent).toContain('Aún no ha pasado');
        expect(elemento().textContent).toContain('Belladona fresca.');
        expect(boton('Poner la plantilla')).toBeUndefined();
        expect(boton('Descartar')).toBeTruthy();
    });

    it('«Poner la plantilla» abre «Adquirir una plantilla» con ella; sin sesión abierta, no se puede', async () => {
        await crear([deLaApi()]);
        const pedidas: SolicitudDeSesion[] = [];
        puerta.solicitudes$.subscribe((s) => pedidas.push(s));
        boton('Poner la plantilla')!.click();
        expect(pedidas).toEqual([{ idPersonaje: 5, modo: 'plantilla', destino: { plantilla: 9 } }]);
        fixture.componentRef.setInput('version', null);
        fixture.detectChanges();
        expect(boton('Poner la plantilla')!.getAttribute('aria-disabled')).toBe('true');
        boton('Poner la plantilla')!.click();
        expect(pedidas.length).toBe(1);
    });

    it('«Quitar la plantilla» la quita con su causa y avisa a la ficha; descartar lo quita de la lista', async () => {
        await crear([deLaApi({ idCambio: 2, que: 'pierde_plantilla', causa: 'Quitar maldición', seEvita: [] })]);
        const fuego = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true, value: 'Quitar maldición' } as any);
        const hechas: number[] = [];
        puerta.subidasHechas$.subscribe((id) => hechas.push(id));
        boton('Quitar la plantilla')!.click();
        await pintar();
        expect(fuego.calls.mostRecent().args[0] as any).toEqual(jasmine.objectContaining({ inputValue: 'Quitar maldición', inputAttributes: { maxlength: '150' } }));
        expect(sesiones.perderPlantilla).toHaveBeenCalledOnceWith(5, { idPlantilla: 9, version: 'aa', concepto: 'Quitar maldición' });
        expect(hechas).toEqual([5]);
        await pintar();
        boton('Descartar')!.click();
        await pintar();
        expect(sesiones.descartarCambioPendiente).toHaveBeenCalledOnceWith(5, 2);
        expect(elemento().querySelector('.cambios')).toBeNull();
    });

    it('si subió de nivel con ella puesta, dice lo que no cuadra', async () => {
        await crear([deLaApi({ que: 'pierde_plantilla', seEvita: [] })]);
        sesiones.perderPlantilla.and.resolveTo(['Le falta 1 dote.']);
        const fuego = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true, value: '' } as any);
        boton('Quitar la plantilla')!.click();
        await pintar();
        await pintar();
        expect((fuego.calls.mostRecent().args[0] as any).text).toContain('Le falta 1 dote.');
    });

    it('«Curar la licantropía», sin cambio que lo pida: solo con una adquirida jugando; un fallo lo dice', async () => {
        await crear([]);
        expect(boton('Curar la licantropía')).toBeUndefined();
        fixture.componentRef.setInput('plantillas', [LOBO]);
        fixture.detectChanges();
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true, value: '' } as any);
        sesiones.perderPlantilla.and.rejectWith(new Error('La ficha ha cambiado.'));
        boton('Curar la licantropía')!.click();
        await pintar();
        await pintar();
        expect(sesiones.perderPlantilla).toHaveBeenCalledOnceWith(5, { idPlantilla: 9, version: 'aa' });
        expect(elemento().querySelector('[role=alert]')?.textContent).toContain('La ficha ha cambiado.');
    });

    it('«Convertirlo» abre «Adquirir una raza mutada» con ella', async () => {
        await crear([deLaApi({ que: 'adquiere_raza', plantilla: null, raza: { id: 1009, nombre: 'Engendro vampírico' }, seEvita: [] })]);
        const pedidas: SolicitudDeSesion[] = [];
        puerta.solicitudes$.subscribe((s) => pedidas.push(s));
        expect(elemento().textContent).toContain('Engendro vampírico');
        boton('Convertirlo')!.click();
        expect(pedidas).toEqual([{ idPersonaje: 5, modo: 'mutacion', destino: { raza: 1009 } }]);
    });

    it('«Cambiar de especie» la abre con su forma, su raza y lo que lo causó', async () => {
        await crear([deLaApi({ que: 'cambia_de_especie', plantilla: null, raza: { id: 8, nombre: 'Orco' }, via: { clave: 'via_a', nombre: 'Así' }, causa: 'Un deseo', seEvita: [] })]);
        const pedidas: unknown[] = [];
        fixture.componentInstance.especie.subscribe((p) => pedidas.push(p));
        expect(elemento().querySelector('.historial__titulo')!.textContent).toBe('Cambia de especie: Orco');
        boton('Cambiar de especie')!.click();
        expect(pedidas).toEqual([{ via: { clave: 'via_a', nombre: 'Así' }, raza: { id: 8, nombre: 'Orco' }, causa: 'Un deseo' }]);
    });

    it('a quien espera levantarse se le puede convertir ya: muerto, no suele seguir en la escena', async () => {
        await crear([deLaApi({ estado: 'incuba', seEvita: [{ con: ['volver_a_la_vida'], texto: 'Devolverlo a la vida.', quedanSegundos: null }] })]);
        expect(elemento().textContent).toContain('Aún no ha pasado');
        expect(boton('Poner la plantilla')).toBeTruthy();
    });

    it('de quien deja de ser un personaje basta con darse por enterado, también sin sesión abierta', async () => {
        await crear([deLaApi({ que: 'deja_de_jugarse', plantilla: null, raza: null, criatura: 'espectro', seEvita: [] })], { version: null });
        expect(elemento().textContent).toContain('espectro');
        boton('Entendido')!.click();
        await pintar();
        expect(sesiones.descartarCambioPendiente).toHaveBeenCalledOnceWith(5, 1);
        expect(elemento().querySelector('.cambios')).toBeNull();
    });

    it('«Subir la característica» la sube en la sesión abierta y avisa a la ficha', async () => {
        await crear([deLaApi({ idCambio: 3, que: 'sube_caracteristica', plantilla: null, caracteristica: { id: 1, nombre: 'Fuerza' }, valor: 2, seEvita: [] })]);
        sesiones.subirCaracteristica.and.resolveTo();
        const hechas: number[] = [];
        puerta.subidasHechas$.subscribe((id) => hechas.push(id));
        expect(elemento().querySelector('.historial__titulo')?.textContent).toBe('Fuerza +2');
        boton('Subir la característica')!.click();
        await pintar();
        expect(sesiones.subirCaracteristica).toHaveBeenCalledOnceWith(5, 3, 'aa');
        expect(hechas).toEqual([5]);
    });

    it('«Quitarle el nivel» a quien ha vuelto a la vida, con el conjuro que dice cómo y lo que se lanzó', async () => {
        await crear([deLaApi({ que: 'vuelve_a_la_vida', plantilla: null, conjuro: { id: 7, nombre: 'Resurrección' }, causa: 'Deseo', seEvita: [] })]);
        const fuego = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
        sesiones.volverALaVida.and.resolveTo({ cuerpo: null, texto: '' });
        expect(elemento().querySelector('.historial__titulo')?.textContent).toBe('Resurrección');
        boton('Quitarle el nivel')!.click();
        await pintar();
        expect(sesiones.volverALaVida).not.toHaveBeenCalled();
        fuego.and.resolveTo({ isConfirmed: true } as any);
        boton('Quitarle el nivel')!.click();
        await pintar();
        await pintar();
        expect(sesiones.volverALaVida).toHaveBeenCalledOnceWith(5, { conjuro: 'Resurrección', version: 'aa', concepto: 'Deseo' });
    });

    it('con un conjuro que cambia el cuerpo, pide abrir «Volver a la vida» con él', async () => {
        await crear([deLaApi({ que: 'vuelve_a_la_vida', plantilla: null, conjuro: { id: 70, nombre: 'Reencarnar' }, causa: 'Una druida', seEvita: [] })]);
        const pedidas: unknown[] = [];
        fixture.componentInstance.otroCuerpo.subscribe((p) => pedidas.push(p));
        boton('Darle su nuevo cuerpo')!.click();
        await pintar();
        expect(pedidas).toEqual([{ idConjuro: 70, causa: 'Una druida', cuerpo: null }]);
        expect(sesiones.volverALaVida).not.toHaveBeenCalled();
    });

    [['Restablecimiento', 'restablecimiento'], ['Restablecimiento mayor', 'restablecimiento_mayor']].forEach(([nombre, conjuro]) => {
        it(`«Restablecer el nivel» con «${nombre}» lo devuelve y avisa a la ficha`, async () => {
            await crear([deLaApi({ que: 'recupera_nivel', plantilla: null, conjuro: { id: 8, nombre }, causa: 'Deseo', seEvita: [] })]);
            const fuego = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
            sesiones.restablecerNivel.and.resolveTo({} as any);
            const hechas: number[] = [];
            puerta.subidasHechas$.subscribe((id) => hechas.push(id));
            boton('Restablecer el nivel')!.click();
            await pintar();
            expect(sesiones.restablecerNivel).not.toHaveBeenCalled();
            fuego.and.resolveTo({ isConfirmed: true } as any);
            boton('Restablecer el nivel')!.click();
            await pintar();
            await pintar();
            expect(sesiones.restablecerNivel).toHaveBeenCalledOnceWith(5, { conjuro: conjuro as any, version: 'aa' });
            expect(hechas).toEqual([5]);
        });
    });

    it('«Elegir el objeto» abre el catálogo sin lo mágico ni lo que pasa del tope, y da el elegido; cerrarlo lo deja como estaba', async () => {
        await crear([deLaApi({ idCambio: 4, que: 'recibe_objeto', plantilla: null, valor: 25000, causa: 'Deseo', seEvita: [] })]);
        sesiones.recibirObjeto.and.resolveTo();
        const hechas: number[] = [];
        puerta.subidasHechas$.subscribe((id) => hechas.push(id));
        const entradas: Record<string, any> = {};
        let instance = { elegida: new EventEmitter<PiezaTienda>(), cancelar: new EventEmitter<void>() };
        const destroy = jasmine.createSpy('destroy');
        (fixture.componentInstance as any).capa = { createComponent: () => ({ instance, destroy, setInput: (clave: string, valor: unknown) => entradas[clave] = valor }) };
        expect(elemento().querySelector('.historial__titulo')?.textContent).toBe('Un objeto sin magia, de hasta 25.000 po');
        boton('Elegir el objeto')!.click();
        await new Promise((seguir) => setTimeout(seguir));
        expect(entradas['politica']).toEqual(jasmine.objectContaining({ objetosMagicos: false, precioMaximo: 25000 }));
        instance.cancelar.emit();
        await pintar();
        await pintar();
        expect(sesiones.recibirObjeto).not.toHaveBeenCalled();
        expect(hechas).toEqual([]);
        instance = { elegida: new EventEmitter<PiezaTienda>(), cancelar: new EventEmitter<void>() };
        boton('Elegir el objeto')!.click();
        await new Promise((seguir) => setTimeout(seguir));
        instance.elegida.emit(nuevaPieza({ tipo: 'armadura', id: 12, nombre: 'Coraza', precio: 200, lote: 1, generico: null, sePone: true } as ArticuloTienda));
        await pintar();
        await pintar();
        expect(sesiones.recibirObjeto).toHaveBeenCalledOnceWith(5, 4, { version: 'aa', pieza: jasmine.objectContaining({ tipo: 'armadura', id: 12, cantidad: 1 }) as any });
        expect(destroy).toHaveBeenCalledTimes(2);
        expect(hechas).toEqual([5]);
    });

    it('«Elegir el objeto» deja elegir uno mágico si el cambio lo dice', async () => {
        await crear([deLaApi({ idCambio: 4, que: 'recibe_objeto', plantilla: null, valor: 30000, conMagia: true, causa: 'Deseo', seEvita: [] })]);
        const entradas: Record<string, any> = {};
        const instance = { elegida: new EventEmitter<PiezaTienda>(), cancelar: new EventEmitter<void>() };
        (fixture.componentInstance as any).capa = { createComponent: () => ({ instance, destroy: () => undefined, setInput: (clave: string, valor: unknown) => entradas[clave] = valor }) };
        expect(elemento().querySelector('.historial__titulo')?.textContent).toBe('Un objeto, que puede ser mágico, de hasta 30.000 po');
        boton('Elegir el objeto')!.click();
        await new Promise((seguir) => setTimeout(seguir));
        expect(entradas['politica']).toEqual(jasmine.objectContaining({ objetosMagicos: true, precioMaximo: 30000 }));
        instance.cancelar.emit();
    });

    it('con el cuerpo que le tocó en la partida, lo dice y lo lleva; con el mismo conjuro, primero el más viejo', async () => {
        const vuelve = (idCambio: number, cuerpo: unknown) => deLaApi({ idCambio, que: 'vuelve_a_la_vida', plantilla: null, conjuro: { id: 70, nombre: 'Reencarnar' }, causa: 'Una druida', seEvita: [], cuerpo });
        const orco = { raza: { id: 8, nombre: 'Orco' }, tirada: 96 };
        await crear([vuelve(1, orco), vuelve(2, { raza: null, tirada: 100 }), deLaApi({ idCambio: 3, que: 'vuelve_a_la_vida', plantilla: null, conjuro: { id: 7, nombre: 'Resurrección' }, seEvita: [] })]);
        const pedidas: unknown[] = [];
        fixture.componentInstance.otroCuerpo.subscribe((p) => pedidas.push(p));
        expect(Array.from(elemento().querySelectorAll('.historial__titulo')).map((t) => t.textContent)).toEqual(['Vuelve en un cuerpo de orco (96)', 'Falta elegir en qué cuerpo vuelve', 'Resurrección']);
        const dar = Array.from(elemento().querySelectorAll('button')).filter((b) => b.textContent?.includes('Darle su nuevo cuerpo'));
        expect(dar.map((b) => b.getAttribute('aria-disabled') === 'true')).toEqual([false, true]);
        expect(boton('Quitarle el nivel')!.getAttribute('aria-disabled')).not.toBe('true');
        dar[1].click();
        expect(pedidas).toEqual([]);
        dar[0].click();
        expect(pedidas).toEqual([{ idConjuro: 70, causa: 'Una druida', cuerpo: orco }]);
    });

    it('«Devolverle su cuerpo» lo pide al historial con lo que lo causó; sin sesión abierta, no', async () => {
        await crear([deLaApi({ que: 'recupera_cuerpo', plantilla: null, causa: 'Deseo', seEvita: [] })]);
        const pedidas: unknown[] = [];
        fixture.componentInstance.suCuerpo.subscribe((causa) => pedidas.push(causa));
        expect(elemento().querySelector('.historial__titulo')?.textContent).toBe('Recupera su cuerpo');
        boton('Devolverle su cuerpo')!.click();
        expect(pedidas).toEqual(['Deseo']);
        fixture.componentRef.setInput('version', null);
        fixture.detectChanges();
        boton('Devolverle su cuerpo')!.click();
        expect(pedidas.length).toBe(1);
    });

    it('un cambio que esta web no conoce se ve con su texto y solo se puede descartar, tras confirmarlo', async () => {
        await crear([deLaApi({ que: 'otra_cosa', plantilla: null, valor: 3, texto: 'Ana ya no proyecta sombra.', seEvita: [] })]);
        expect(elemento().querySelector('.historial__titulo')?.textContent).toBe('Otro cambio');
        expect(elemento().textContent).toContain('Ana ya no proyecta sombra.');
        expect(Array.from(elemento().querySelectorAll('button')).map((b) => b.textContent?.trim())).toEqual(['Descartar']);
        const fuego = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
        boton('Descartar')!.click();
        await pintar();
        expect(sesiones.descartarCambioPendiente).not.toHaveBeenCalled();
        fuego.and.resolveTo({ isConfirmed: true } as any);
        boton('Descartar')!.click();
        await pintar();
        await pintar();
        expect(sesiones.descartarCambioPendiente).toHaveBeenCalledOnceWith(5, 1);
    });
});
