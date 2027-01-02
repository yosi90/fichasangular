import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ConjuroVueltaALaVida } from 'src/app/interfaces/sesiones';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { AppToastService } from 'src/app/services/app-toast.service';
import { RazaService } from 'src/app/services/raza.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { VolverALaVidaComponent } from './volver-a-la-vida.component';

const CONJUROS: ConjuroVueltaALaVida[] = [
    { id: 1, nombre: 'Resurrección', pierdeNivel: true, cuerpo: null },
    { id: 3, nombre: 'Resurrección verdadera', pierdeNivel: false, cuerpo: null },
    {
        id: 2, nombre: 'Reencarnar', pierdeNivel: true, cuerpo: {
            idTipoDeLaTabla: 1, tabla: [{ desde: 1, hasta: 50, raza: { id: 7, nombre: 'Elfo' } }, { desde: 51, hasta: 99, raza: { id: 8, nombre: 'Orco' } }, { desde: 100, hasta: 100, raza: null }],
        },
    },
];
const PJ = { Id: 5, Nombre: 'Tordek', tipo: 'pj', Tipo_criatura: { Id: 1 }, Plantillas: [{ Id: 9, Nombre: 'Celestial' }] };
const CAMBIO = {
    raza: { id: 8, nombre: 'Orco' }, era: { id: 7, nombre: 'Elfo' }, tirada: 60, nepAntes: 5, nepDespues: 6,
    plantillasPerdidas: ['Celestial'], dotesSinPrerrequisitos: ['Gran hendidura'], avisos: ['Su equipo sigue siendo del tamaño que tenía.'],
};

describe('VolverALaVidaComponent', () => {
    let fixture: ComponentFixture<VolverALaVidaComponent>;
    let component: VolverALaVidaComponent;
    let sesiones: jasmine.SpyObj<SesionesService>;
    let terminar: jasmine.Spy;
    let hechas: number[];
    let toasts: jasmine.SpyObj<AppToastService>;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const enviar = (): HTMLButtonElement => elemento().querySelector('button[type=submit]') as HTMLButtonElement;
    const pintar = async (): Promise<void> => {
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    };

    async function crear(entradas: Record<string, unknown> = {}): Promise<void> {
        sesiones = jasmine.createSpyObj<SesionesService>('SesionesService', ['conjurosQueDevuelvenLaVida', 'volverALaVida']);
        sesiones.conjurosQueDevuelvenLaVida.and.resolveTo(CONJUROS);
        sesiones.volverALaVida.and.resolveTo({ cuerpo: CAMBIO, texto: 'volvió en otro cuerpo' });
        toasts = jasmine.createSpyObj<AppToastService>('AppToastService', ['showSuccess']);
        terminar = jasmine.createSpy('alTerminar');
        const puerta = new SubidaNivelPuertaService();
        hechas = [];
        puerta.subidasHechas$.subscribe((id) => hechas.push(id));
        await TestBed.configureTestingModule({
            imports: [VolverALaVidaComponent],
            providers: [{ provide: SesionesService, useValue: sesiones }, { provide: SubidaNivelPuertaService, useValue: puerta },
                { provide: AppToastService, useValue: toasts },
                { provide: RazaService, useValue: { getRazas: () => of([{ Id: 30, Nombre: 'Trol' }, { Id: 31, Nombre: 'Vampiro', Mutada: true }, { Id: 32, Nombre: 'Dragón', Pasos_edad: [{ Id: 1 }] }, { Id: 33, Nombre: 'Gólem', Solo_pnj: true }]) } }],
        }).compileComponents();
        fixture = TestBed.createComponent(VolverALaVidaComponent);
        component = fixture.componentInstance;
        for (const [clave, valor] of Object.entries({ pj: PJ, version: 'aa', alTerminar: terminar, ...entradas }))
            fixture.componentRef.setInput(clave, valor);
        await pintar();
    }

    it('quien juega tira en la tabla, ve la raza que sale y vuelve con ella; después, lo que cambió', async () => {
        await crear({ idConjuro: 2, causa: 'Una druida' });
        expect(elemento().querySelector('select[name=raza]')).toBeNull();
        expect(enviar().disabled).toBeTrue();
        component.tirada = 60;
        await pintar();
        expect(elemento().querySelector('.vuelta__sale')?.textContent).toBe('Vuelve en un cuerpo de orco.');
        enviar().click();
        await pintar();
        expect(sesiones.volverALaVida).toHaveBeenCalledOnceWith(5, { conjuro: 'Reencarnar', version: 'aa', concepto: 'Una druida', cuerpo: { tirada: 60 } });
        expect(hechas).toEqual([5]);
        expect(terminar).not.toHaveBeenCalled();
        expect(toasts.showSuccess).not.toHaveBeenCalled();
        const texto = elemento().textContent;
        ['Elfo → Orco', 'NEP 5 → 6', 'Pierde Celestial', 'Gran hendidura', 'Su equipo sigue siendo'].forEach((t) => expect(texto).toContain(t));
    });

    it('«Tirar» da de 1 a 100; con un 100, o si la tabla no es de su tipo, lo elige el máster', async () => {
        await crear({ idConjuro: 2 });
        component.tirar();
        expect(component.tiradaValida).toBeTrue();
        component.tirada = 100;
        await pintar();
        expect(elemento().querySelector('.vuelta__sale')?.textContent).toBe('Con un 100, el cuerpo lo elige el máster.');
        expect(enviar().disabled).toBeTrue();
        component.tirada = 60;
        fixture.componentRef.setInput('pj', { ...PJ, Tipo_criatura: { Id: 2 } });
        await pintar();
        expect(elemento().querySelector('.vuelta__sale')?.textContent).toContain('otro tipo de criatura');
        expect(enviar().disabled).toBeTrue();
    });

    it('quien decide elige el cuerpo entre las razas que valen, lo que conserva y si cobra el ajuste', async () => {
        await crear({ idConjuro: 2, decideLaFicha: true });
        const razas = Array.from(elemento().querySelectorAll('select[name=raza] option')).map((o) => o.textContent?.trim());
        expect(razas).toEqual(['El de la tirada', 'Trol']);
        component.idRaza = 30;
        component.conservar(9, true);
        component.sinAjusteDeNivel = true;
        await pintar();
        enviar().click();
        await pintar();
        expect(sesiones.volverALaVida.calls.mostRecent().args[1]).toEqual({ conjuro: 'Reencarnar', version: 'aa', cuerpo: { raza: 30, conserva: [9], sinAjusteDeNivel: true } });
    });

    it('uno que no cambia la ficha también se ofrece; al hacerlo se cierra y lo dice con la frase de la API', async () => {
        await crear();
        sesiones.volverALaVida.and.resolveTo({ cuerpo: null, texto: 'vuelve a la vida (resurrección verdadera)' });
        expect(component.conjuros.map((c) => c.nombre)).toEqual(['Resurrección', 'Resurrección verdadera', 'Reencarnar']);
        expect(enviar().disabled).toBeTrue();
        component.idConjuro = 3;
        await pintar();
        expect(elemento().querySelector('input[name=tirada]')).toBeNull();
        enviar().click();
        await pintar();
        expect(sesiones.volverALaVida).toHaveBeenCalledOnceWith(5, { conjuro: 'Resurrección verdadera', version: 'aa' });
        expect(hechas).toEqual([5]);
        expect(toasts.showSuccess).toHaveBeenCalledOnceWith('Tordek vuelve a la vida (resurrección verdadera)');
        expect(terminar).toHaveBeenCalled();
    });

    describe('ya ha vuelto en la partida', () => {
        const ORCO = { raza: { id: 8, nombre: 'Orco' }, tirada: 96 };
        const pedido = (): any => sesiones.volverALaVida.calls.mostRecent().args[1];
        const volver = async (): Promise<void> => {
            await pintar();
            expect(enviar().disabled).toBeFalse();
            await component.guardar();
        };

        it('quien juega lo ve puesto, no lo cambia y lo acepta sin repetirlo', async () => {
            await crear({ idConjuro: 2, cuerpo: ORCO });
            expect(elemento().querySelector('input[name=tirada], select[name=raza]')).toBeNull();
            expect(elemento().querySelector('.vuelta__sale')?.textContent).toBe('Vuelve en un cuerpo de orco (96).');
            await volver();
            expect(pedido()).toEqual({ conjuro: 'Reencarnar', version: 'aa' });
        });

        it('si falta elegirlo, a quien juega se le dice y no puede; quien decide elige la raza', async () => {
            await crear({ idConjuro: 2, cuerpo: { raza: null, tirada: 100 } });
            expect(elemento().querySelector('.vuelta__sale')?.textContent).toBe('El cuerpo lo elige el máster.');
            expect(enviar().disabled).toBeTrue();
            fixture.componentRef.setInput('decideLaFicha', true);
            fixture.componentRef.setInput('cuerpo', { raza: null, tirada: 100 });
            await pintar();
            expect(enviar().disabled).toBeTrue();
            component.idRaza = 30;
            await volver();
            expect(pedido().cuerpo).toEqual({ raza: 30 });
        });

        it('quien decide: tal cual, solo lo que añade; cambiado, la tirada o la raza', async () => {
            await crear({ idConjuro: 2, cuerpo: ORCO, decideLaFicha: true });
            expect(component.tirada).toBe(96);
            component.conservar(9, true);
            await volver();
            expect(pedido().cuerpo).toEqual({ conserva: [9] });
            component.hecho = null;
            component.conservar(9, false);
            component.tirada = 10;
            await volver();
            expect(pedido().cuerpo).toEqual({ tirada: 10 });
            component.hecho = null;
            component.idRaza = 30;
            await volver();
            expect(pedido().cuerpo).toEqual({ raza: 30 });
        });

        it('una raza que no sale de la tabla queda elegida, también si el formulario ya estaba abierto', async () => {
            await crear({ decideLaFicha: true });
            component.idConjuro = 1;
            fixture.componentRef.setInput('idConjuro', 2);
            fixture.componentRef.setInput('cuerpo', { raza: { id: 99, nombre: 'Kóbold' }, tirada: null });
            await pintar();
            expect(component.conjuroFijo).toBeTrue();
            expect(component.idRaza).toBe(99);
            expect(component.razas.map((r) => r.Nombre)).toEqual(['Kóbold', 'Trol']);
            await volver();
            expect(pedido()).toEqual({ conjuro: 'Reencarnar', version: 'aa' });
        });
    });

    it('si no se puede calcular, lo que falta, una cosa por línea', async () => {
        await crear({ idConjuro: 2 });
        sesiones.volverALaVida.and.rejectWith(new ProfileApiError('No se puede.', 'cuerpo_sin_calcular', 409, 'cuerpo', ['Un rasgo a elegir.', 'Su edad.']));
        component.tirada = 3;
        await pintar();
        enviar().click();
        await pintar();
        expect(Array.from(elemento().querySelectorAll('.vuelta__error li')).map((li) => li.textContent)).toEqual(['Un rasgo a elegir.', 'Su edad.']);
        expect(elemento().querySelector('.vuelta__error span')?.textContent).toContain('con ese cuerpo');
        sesiones.volverALaVida.and.rejectWith(new ProfileApiError('No se puede.', 'nivel_sin_apuntar', 409, null, ['Su dado de golpe.']));
        enviar().click();
        await pintar();
        expect(elemento().querySelector('.vuelta__error span')?.textContent).toContain('el nivel que pierde');
        expect(hechas).toEqual([]);
    });
});
