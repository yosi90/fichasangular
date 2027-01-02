import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Auth } from '@angular/fire/auth';
import { of } from 'rxjs';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { PlantillaService } from 'src/app/services/plantilla.service';
import { UserSettingsService } from 'src/app/services/user-settings.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { normalizePlantillaApi } from 'src/app/services/utils/plantilla-mapper';
import { crearMotorDePlantillas } from 'src/testing/motor-de-plantillas';
import { plantillaApiDeEjemplo } from 'src/testing/plantilla-api';
import { QuitarPlantillaComponent } from './quitar-plantilla.component';

const causa = (Clave: string, Nombre: string) => ({ Clave, Nombre, Texto: 'Ha evitado 40 puntos de daño.', Manual: { Id: 9, Nombre: 'Manual de monstruos V', Pagina: 49 } });
const plantilla = (mas: Record<string, unknown>) => normalizePlantillaApi(plantillaApiDeEjemplo({ Nacimiento: false, Licantronia_dg: null, Se_pierde: null, Dotes: [], ...mas }));
const PLANTILLAS = [
    plantilla({ Id: 1, Nombre: 'Lobuno', Licantronia_dg: { Id_dado: 3, Dado: 'd8', Multiplicador: 2, Suma: 0, Tipo_criatura: { Id: 2, Nombre: 'Animal' } } }),
    plantilla({ Id: 2, Nombre: 'Bautizado', Se_pierde: { Causas: [causa('dano_evitado', 'Su resistencia ha evitado 40 puntos')], Conserva: [{ Id: 71, Nombre: 'Ojo perdido' }, { Id: 72, Nombre: 'Rostro borrado' }] } }),
    plantilla({ Id: 3, Nombre: 'Del oasis', Nacimiento: true, Se_pierde: { Causas: [causa('lejos', 'Lejos de su oasis')], Conserva: [] } }),
    plantilla({ Id: 4, Nombre: 'Celestial', Nacimiento: true }),
    plantilla({ Id: 5, Nombre: 'Sin regla' }),
];
const HECHO = { plantilla: { id: 2, nombre: 'Bautizado' }, nepAntes: 5, nepDespues: 3, conserva: ['Ojo perdido'], porRevisar: ['Pasa del máximo de 6 rangos en Trepar.'] };

describe('QuitarPlantillaComponent', () => {
    let fixture: ComponentFixture<QuitarPlantillaComponent>;
    let component: QuitarPlantillaComponent;
    let sesiones: jasmine.SpyObj<SesionesService>;
    let motor: jasmine.SpyObj<MotorDesdeFichaService>;
    let terminar: jasmine.Spy;
    let hechas: number[];
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const texto = (): string => `${elemento().textContent}`.replace(/\s+/g, ' ');
    const enviar = (): HTMLButtonElement => elemento().querySelector('button[type=submit]') as HTMLButtonElement;
    const pedido = (): any => sesiones.perderPlantilla.calls.mostRecent().args[1];
    const pintar = async (): Promise<void> => {
        for (let i = 0; i < 3; i++) {
            fixture.changeDetectorRef.markForCheck();
            fixture.detectChanges();
            await fixture.whenStable();
        }
        fixture.detectChanges();
    };
    const quitables = (...ids: number[]) => ids.map((id) => ({ id, nombre: PLANTILLAS.find((p) => p.Id === id)!.Nombre }));

    beforeEach(async () => {
        sesiones = jasmine.createSpyObj<SesionesService>('SesionesService', ['perderPlantilla']);
        sesiones.perderPlantilla.and.resolveTo(HECHO);
        motor = jasmine.createSpyObj<MotorDesdeFichaService>('MotorDesdeFichaService', ['cargarSesionDeJuego', 'hidratar', 'cuerpoDelMotor']);
        const puerta = new SubidaNivelPuertaService();
        hechas = [];
        puerta.subidasHechas$.subscribe((id) => hechas.push(id));
        await TestBed.configureTestingModule({
            imports: [QuitarPlantillaComponent],
            providers: [
                { provide: Auth, useValue: { currentUser: { uid: 'u' } } },
                { provide: UserSettingsService, useValue: {} },
                { provide: SesionesService, useValue: sesiones }, { provide: SubidaNivelPuertaService, useValue: puerta }, { provide: MotorDesdeFichaService, useValue: motor },
                { provide: PlantillaService, useValue: { getPlantilla: (id: number) => of(PLANTILLAS.find((p) => p.Id === id)) } },
            ],
        }).compileComponents();
    });

    async function crear(entradas: Record<string, unknown>): Promise<void> {
        terminar = jasmine.createSpy('alTerminar');
        fixture = TestBed.createComponent(QuitarPlantillaComponent);
        component = fixture.componentInstance;
        for (const [clave, valor] of Object.entries({ pj: { Id: 5, Nombre: 'Tordek' }, version: 'aa', alTerminar: terminar, ...entradas }))
            fixture.componentRef.setInput(clave, valor);
        await pintar();
    }

    it('con varias, se elige cuál; sus causas con su manual, lo que conserva y, al acabar, lo que ha cambiado', async () => {
        await crear({ plantillas: quitables(1, 2) });
        expect(enviar().disabled).toBeTrue();
        component.idPlantilla = 2;
        void component.alElegir();
        await pintar();
        expect(component.causas.map((c) => c.nombre)).toEqual(['Su resistencia ha evitado 40 puntos', 'Otra']);
        expect(texto()).toContain('Conserva para siempre: Ojo perdido y Rostro borrado');
        expect(enviar().disabled).toBeTrue();
        component.causa = component.causas[0];
        await pintar();
        expect(texto()).toContain('Ha evitado 40 puntos de daño. Manual de monstruos V, pág. 49');
        enviar().click();
        await pintar();
        expect(pedido()).toEqual({ idPlantilla: 2, version: 'aa', causa: 'dano_evitado' });
        expect(hechas).toEqual([5]);
        expect(texto()).toContain('Ya no tiene «Bautizado»');
        expect(Array.from(elemento().querySelectorAll('li')).map((li) => li.textContent!.trim())).toEqual([
            'NEP 5 → 3', 'Conserva para siempre: Ojo perdido', 'Pasa del máximo de 6 rangos en Trepar. Se arregla en «Corregir la ficha».']);
        elemento().querySelector('button')!.click();
        expect(terminar).toHaveBeenCalled();
    });

    it('la que no tiene regla, por lo que se diga, que es obligatorio', async () => {
        await crear({ plantillas: quitables(5) });
        expect(elemento().querySelector('select')).toBeNull();
        expect(texto()).toContain('Sin regla');
        expect(texto()).toContain('Por qué la pierde');
        expect(enviar().disabled).toBeTrue();
        component.concepto = ' Un deseo ';
        await pintar();
        enviar().click();
        await pintar();
        expect(pedido()).toEqual({ idPlantilla: 5, version: 'aa', causa: 'otra', concepto: 'Un deseo' });
    });

    it('la licantropía contagiada se cura, sin causa; la heredada, solo por su regla, y sin ella no se quita', async () => {
        await crear({ plantillas: quitables(1) });
        expect(component.causas.map((c) => c.nombre)).toEqual(['Se cura', 'Otra']);
        component.causa = component.causas[0];
        await pintar();
        enviar().click();
        await pintar();
        expect(pedido()).toEqual({ idPlantilla: 1, version: 'aa' });

        await crear({ plantillas: quitables(3) });
        expect(component.causas.map((c) => c.clave)).toEqual(['lejos']);
        expect(texto()).toContain('Lejos de su oasis.');
        expect(enviar().disabled).toBeFalse();

        await crear({ plantillas: quitables(4) });
        expect(elemento().querySelector('[role=alert]')!.textContent).toContain('Nació con ella');
        expect(enviar().disabled).toBeTrue();
    });

    it('la de un cambio pendiente, con lo que la causó y sin preguntar por qué; un fallo lo dice', async () => {
        await crear({ plantillas: quitables(1, 2), pedida: { plantilla: { id: 2, nombre: 'Bautizado' }, causa: 'Un milagro' } });
        expect(elemento().querySelector('select')).toBeNull();
        sesiones.perderPlantilla.and.rejectWith(new ProfileApiError('Abre una sesión.', 'sin_sesion', 409));
        enviar().click();
        await pintar();
        expect(pedido()).toEqual({ idPlantilla: 2, version: 'aa', concepto: 'Un milagro' });
        expect(elemento().querySelector('[role=alert]')!.textContent).toContain('Abre una sesión.');
        expect(motor.cargarSesionDeJuego).not.toHaveBeenCalled();
    });

    ['plantilla_de_la_creacion', 'plantilla_perdida_no_cuadra'].forEach((code) => {
        it(`con «${code}» calcula la ficha sin ella, la enseña y la manda al confirmar`, async () => {
            const { guardado, hidratar, cuerpoDelMotor } = crearMotorDePlantillas(PLANTILLAS[1]);
            motor.cargarSesionDeJuego.and.resolveTo({ historial: { experiencia: { nivel: 5, px: 11000 } }, cargada: { sesion: { version: 'bb' }, entrada: guardado.entrada, pj: guardado.personaje } } as any);
            motor.hidratar.and.callFake(async (svc) => hidratar(svc));
            motor.cuerpoDelMotor.and.callFake(cuerpoDelMotor);
            await crear({ plantillas: quitables(2) });
            component.causa = component.causas[0];
            await pintar();
            sesiones.perderPlantilla.and.rejectWith(new ProfileApiError('Hace falta su ficha.', code, 409));
            enviar().click();
            await pintar();
            expect(elemento().querySelector('[role=alert]')).toBeNull();
            expect(texto()).toContain('Cómo queda');
            expect(texto()).toContain('NEP: 5 → 2');
            expect(hechas).toEqual([]);

            sesiones.perderPlantilla.and.resolveTo(HECHO);
            enviar().click();
            await pintar();
            expect(pedido().version).toBe('bb');
            expect(pedido().causa).toBe('dano_evitado');
            expect(pedido().ficha.colecciones.plantillas).toEqual([]);
            expect(hechas).toEqual([5]);
        });
    });

    it('pide la puntuación que recupera y no estaba guardada', async () => {
        await crear({ plantillas: quitables(5) });
        component.concepto = 'Un deseo';
        component.sinElla = { ficha: {} as any, cambios: [], sinPuntuacion: ['Constitucion'], sobra: ['1 dote'] };
        await pintar();
        expect(texto()).toContain('Constitución que recupera');
        expect(enviar().disabled).toBeTrue();
        component.puntuaciones = { Constitucion: 14 };
        await pintar();
        expect(enviar().disabled).toBeFalse();
    });

    it('cabe en un móvil de 320 px', async () => {
        await crear({ plantillas: [{ id: 1, nombre: 'Licántropo (jabalí) [Infectado] con un nombre bastante largo' }, ...quitables(2)] });
        component.idPlantilla = 2;
        void component.alElegir();
        await pintar();
        component.causa = component.causas[1];
        component.sinElla = { ficha: {} as any, cambios: [], sinPuntuacion: ['Constitucion'], sobra: [] };
        component.cambios = ['Pierde los rasgos: Castigar al bien, Resistencia divina, Visión en la oscuridad 60 pies'];
        elemento().style.cssText = 'display: block; width: 288px';
        await pintar();
        const formulario = elemento().querySelector('form')!;
        expect(formulario.scrollWidth).toBeLessThanOrEqual(formulario.clientWidth);
    });
});
