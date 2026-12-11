import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { Raza } from 'src/app/interfaces/raza';
import { RazaService } from 'src/app/services/raza.service';
import { AVISO_AVANCE_ATAQUES_ESPECIALES, AVISO_AVANCE_VD_DOBLADO } from 'src/app/services/utils/avance-dg';
import { normalizeRazaApi } from 'src/app/services/utils/raza-mapper';
import { limpio } from 'src/testing/ficha-detalle';
import { ID_RAZA_CON_AVANCE, razaAvanzadaDetalleApi, razaConAvanceApi, razaConAvanceDetalleApi } from 'src/testing/raza-con-avance';
import { AvanceMonstruoComponent } from './avance-monstruo.component';

describe('AvanceMonstruoComponent (el bloque «Avance» del detalle del monstruo; fase 5, tanda 5b)', () => {
    let fixture: ComponentFixture<AvanceMonstruoComponent>;
    let component: AvanceMonstruoComponent;
    let razaSvc: { getRaza: jasmine.Spy; getRazaAvanzada: jasmine.Spy; };
    let dgsAvisados: (number | null)[];

    const gargola = (): Raza => normalizeRazaApi(razaConAvanceDetalleApi());
    const avanzada = (dgs: number, avance: any = {}): Raza => normalizeRazaApi(razaAvanzadaDetalleApi(dgs, avance));
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const bloque = (): HTMLElement | null => elemento().querySelector('.monstruo-avance');
    const radios = (): HTMLInputElement[] => Array.from(elemento().querySelectorAll('.monstruo-avance input[type="radio"]'));
    const radio = (dgs: number): HTMLInputElement => radios().find((r) => r.value === `${dgs}`)!;
    const filas = (): string[][] => Array.from(elemento().querySelectorAll('.comparacion-avance__tabla tbody tr'))
        .map((fila) => Array.from(fila.children).map((celda) => limpio(celda)));
    const estado = (): string => limpio(elemento().querySelector('.monstruo-avance [role="status"]'));
    const error = (): HTMLElement | null => elemento().querySelector('.comparacion-avance__error');

    beforeEach(async () => {
        dgsAvisados = [];
        razaSvc = {
            getRaza: jasmine.createSpy('getRaza').and.callFake(async () => of(gargola())),
            getRazaAvanzada: jasmine.createSpy('getRazaAvanzada'),
        };
        await TestBed.configureTestingModule({
            imports: [AvanceMonstruoComponent],
            providers: [{ provide: RazaService, useValue: razaSvc }],
        }).compileComponents();
        fixture = TestBed.createComponent(AvanceMonstruoComponent);
        component = fixture.componentInstance;
    });

    async function abrir(idRaza = ID_RAZA_CON_AVANCE, vez = 1): Promise<void> {
        fixture.componentRef.setInput('vez', vez);
        fixture.componentRef.setInput('idRaza', idRaza);
        fixture.componentRef.setInput('alCambiarDgs', (dgs: number | null) => dgsAvisados.push(dgs));
        fixture.detectChanges();
        await component.carga;
        fixture.detectChanges();
    }

    async function elegir(dgs: number): Promise<void> {
        radio(dgs).click();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    it('con su raza de la caché: «Avance», los DG del manual elegidos y sin tabla', async () => {
        await abrir();
        expect(razaSvc.getRaza).toHaveBeenCalledWith(ID_RAZA_CON_AVANCE);
        const seccion = bloque()!;
        expect(limpio(seccion.querySelector('legend'))).toBe('Avance');
        expect(seccion.getAttribute('aria-labelledby')).toBe(seccion.querySelector('legend')!.id);
        expect(radios().map((r) => r.getAttribute('aria-label'))).toEqual([
            '4 DG · Mediano · VD 4', '5 DG · Mediano · VD 4', '6 DG · Mediano · VD 5', '7 DG · Grande · VD 7', '8 DG · Grande · VD 7',
            '9 DG · Grande · VD 7', '10 DG · Grande · VD 7', '11 DG · Grande · VD 7', '12 DG · Grande · VD 7',
        ]);
        expect(radio(4).checked).toBeTrue();
        expect(elemento().querySelector('.comparacion-avance__tabla')).toBeNull();
        expect(estado()).toBe('');
    });

    it('al elegir 12 DG: cargando y, al llegar, solo lo que cambia (sin los puntos de habilidad), lo del tamaño y el aviso', async () => {
        let responder!: (raza: Raza) => void;
        razaSvc.getRazaAvanzada.and.returnValue(new Promise<Raza>((r) => responder = r));
        await abrir();
        radio(12).click();
        fixture.detectChanges();

        expect(razaSvc.getRazaAvanzada).toHaveBeenCalledWith(ID_RAZA_CON_AVANCE, 12);
        expect(dgsAvisados).toEqual([12]);
        expect(bloque()!.getAttribute('aria-busy')).toBe('true');
        expect(estado()).toBe('Calculando el avance a 12 DG');
        expect(elemento().querySelector('.comparacion-avance__esqueleto')).not.toBeNull();

        responder(avanzada(12));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(bloque()!.getAttribute('aria-busy')).toBeNull();
        expect(estado()).toBe('');
        expect(Array.from(elemento().querySelectorAll('.comparacion-avance__tabla thead th')).map((th) => limpio(th)))
            .toEqual(['Dato', 'Manual', '12 DG']);
        expect(filas()).toEqual([
            ['Dados de golpe', '4d8', '12d8'],
            ['Tamaño', 'Mediano', 'Grande mod. −1, presa +4, Esconderse −4'],
            ['Valor de desafío', '4', '7'],
            ['Ataque base', '+4', '+12'],
            ['Salvaciones base', 'Fortaleza +1, Reflejos +4, Voluntad +4', 'Fortaleza +4, Reflejos +8, Voluntad +8'],
            ['Armadura natural', '+4', '+6'],
            ['Espacio / alcance', "5' / 5'", "10' / 10'"],
            ['Armas naturales', '2 garras 1d4, Mordisco 1d6 (ataque secundario)', '2 garras 1d6, Mordisco 1d8 (ataque secundario)'],
            ['Dotes', '2', '5'],
        ]);
        const lateral = elemento().querySelector('.comparacion-avance__lateral')!;
        expect(limpio(lateral.querySelector('h3'))).toBe('Características por el tamaño');
        expect(Array.from(lateral.querySelectorAll('dt, dd')).map((n) => limpio(n)))
            .toEqual(['Fuerza', '+8', 'Destreza', '−2', 'Constitución', '+4']);
        expect(limpio(lateral.querySelector('.comparacion-avance__nota'))).toBe('Gana +1 a una característica a los 8 y a los 12 DG.');
        expect(Array.from(lateral.querySelectorAll('.comparacion-avance__aviso')).map((p) => limpio(p))).toEqual([AVISO_AVANCE_ATAQUES_ESPECIALES]);
        expect(limpio(elemento())).not.toContain('Puntos de habilidad');
    });

    it('sin mejoras ni características por el tamaño, no salen; con el VD doblado, los dos avisos', async () => {
        razaSvc.getRazaAvanzada.and.resolveTo(avanzada(12, { Mejoras: [], Caracteristicas: { Fuerza: 0, Destreza: 0, Constitucion: 0 }, Vd_doblado: true }));
        await abrir();
        await elegir(12);
        const lateral = elemento().querySelector('.comparacion-avance__lateral')!;
        expect(lateral.querySelector('h3')).toBeNull();
        expect(lateral.querySelector('.comparacion-avance__nota')).toBeNull();
        expect(Array.from(lateral.querySelectorAll('.comparacion-avance__aviso')).map((p) => limpio(p)))
            .toEqual([AVISO_AVANCE_ATAQUES_ESPECIALES, AVISO_AVANCE_VD_DOBLADO]);
    });

    it('descarta la respuesta de una petición anterior', async () => {
        let responder8!: (raza: Raza) => void;
        razaSvc.getRazaAvanzada.and.callFake((_: number, dgs: number) => dgs === 8
            ? new Promise<Raza>((r) => responder8 = r)
            : Promise.resolve(avanzada(12)));
        await abrir();
        radio(8).click();
        await elegir(12);
        responder8(avanzada(8));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(component.dgsAvance).toBe(12);
        expect(filas()[0]).toEqual(['Dados de golpe', '4d8', '12d8']);
        expect(radio(12).checked).toBeTrue();
    });

    it('con un error: la frase de la API o la nuestra, y «Reintentar» vuelve a pedirlo', async () => {
        razaSvc.getRazaAvanzada.and.rejectWith(new ProfileApiError('Esa raza no avanza a esos DG.', 'dgs_avance_no_validos', 400, 'dgs'));
        await abrir();
        await elegir(12);
        expect(limpio(error()?.querySelector('span'))).toBe('Esa raza no avanza a esos DG.');
        expect(elemento().querySelector('.comparacion-avance__tabla')).toBeNull();

        razaSvc.getRazaAvanzada.and.rejectWith(new ProfileApiError('No hay conexión con Rol. Revisa tu red y vuelve a probar.', '', 0));
        Array.from(error()!.querySelectorAll('button')).find((b) => limpio(b) === 'Reintentar')!.click();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(razaSvc.getRazaAvanzada).toHaveBeenCalledTimes(2);
        expect(limpio(error()?.querySelector('span'))).toBe('No se ha podido calcular el avance a 12 DG.');

        razaSvc.getRazaAvanzada.and.resolveTo(avanzada(12));
        Array.from(error()!.querySelectorAll('button')).find((b) => limpio(b) === 'Reintentar')!.click();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(error()).toBeNull();
        expect(filas().length).toBe(9);
    });

    it('de vuelta a los del manual: sin pedir nada, sin tabla y avisa con null', async () => {
        razaSvc.getRazaAvanzada.and.resolveTo(avanzada(12));
        await abrir();
        await elegir(12);
        await elegir(4);
        expect(razaSvc.getRazaAvanzada).toHaveBeenCalledTimes(1);
        expect(elemento().querySelector('.comparacion-avance__tabla')).toBeNull();
        expect(dgsAvisados).toEqual([12, null]);
    });

    it('con otro monstruo empieza de nuevo, en los DG del manual y sin avisar', async () => {
        razaSvc.getRazaAvanzada.and.resolveTo(avanzada(12));
        await abrir();
        await elegir(12);
        await abrir(ID_RAZA_CON_AVANCE, 2);
        expect(component.dgsAvance).toBeNull();
        expect(radio(4).checked).toBeTrue();
        expect(elemento().querySelector('.comparacion-avance__tabla')).toBeNull();
        expect(dgsAvisados).toEqual([12]);
    });

    it('no sale si su raza no avanza o no se puede leer', async () => {
        razaSvc.getRaza.and.callFake(async () => of(normalizeRazaApi(razaConAvanceApi({ Avance_dg: null }))));
        await abrir();
        expect(bloque()).toBeNull();

        razaSvc.getRaza.and.rejectWith(new Error('sin red'));
        await abrir(ID_RAZA_CON_AVANCE, 2);
        expect(bloque()).toBeNull();
    });
});
