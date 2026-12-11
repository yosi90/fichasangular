import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Auth } from '@angular/fire/auth';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { AvanceDgDisponiblePersonaje } from 'src/app/interfaces/personaje';
import { CampanaService } from 'src/app/services/campana.service';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { RazaService } from 'src/app/services/raza.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { UserSettingsService } from 'src/app/services/user-settings.service';
import { normalizeRazaApi } from 'src/app/services/utils/raza-mapper';
import { razaAvanzadaApi, razaConAvanceApi } from 'src/testing/raza-con-avance';
import { AnadirDgRacialesComponent, avanceDgDelSelector } from './anadir-dg-raciales.component';

describe('AnadirDgRacialesComponent (añadir DG raciales en una sesión, tanda 5c)', () => {
    let fixture: ComponentFixture<AnadirDgRacialesComponent>;
    let motor: jasmine.SpyObj<MotorDesdeFichaService>;
    let razaSvc: jasmine.SpyObj<RazaService>;

    const MEDIANO = { id: 5, nombre: 'Mediano' };
    const GRANDE = { id: 6, nombre: 'Grande' };
    const opcion = (dgs: number, extra: Record<string, unknown> = {}) => ({
        dgs, tamano: dgs <= 6 ? MEDIANO : GRANDE, vd: dgs <= 6 ? 4 : 6, dgsAnadidos: dgs - 4, dotes: Math.floor(dgs / 3) - 1,
        mejoras: dgs >= 8 ? [8] : [], puntosHabilidad: dgs - 4, admitida: true, motivo: null, ...extra,
    });
    const disponible = (opciones: any[]): AvanceDgDisponiblePersonaje => ({ dgs: 4, dgsMaximos: 12, dado: 8, opciones });

    /** El componente con la carga de la sesión simulada (sin `pj`, el error de `cargarSesionDeJuego`). */
    async function crear(pj: Record<string, unknown> | null, error = '', personaje: Record<string, unknown> = {}): Promise<AnadirDgRacialesComponent> {
        motor = jasmine.createSpyObj<MotorDesdeFichaService>('MotorDesdeFichaService', ['cargarSesionDeJuego', 'hidratar', 'cuerpoDelMotor']);
        motor.cargarSesionDeJuego.and.callFake(async () => {
            if (!pj)
                throw new Error(error);
            return {
                historial: {} as any,
                cargada: { sesion: { numero: 3, version: 'v' }, entrada: { personaje: { idRaza: 21, idRazaBase: 417, tipo: 'pnj', ...personaje } }, pj } as any,
            };
        });
        motor.hidratar.and.resolveTo();
        motor.cuerpoDelMotor.and.returnValue({ personaje: {} } as any);
        razaSvc = jasmine.createSpyObj<RazaService>('RazaService', ['getRazaSobreBase', 'getRazaAvanzada']);
        razaSvc.getRazaSobreBase.and.callFake(async (_id, _base, _paso, _momento, dgs) =>
            normalizeRazaApi(dgs ? razaAvanzadaApi(dgs) : razaConAvanceApi()));
        await TestBed.configureTestingModule({
            imports: [AnadirDgRacialesComponent, NoopAnimationsModule],
            providers: [
                { provide: Auth, useValue: { currentUser: { uid: 'cuenta-a' } } },
                { provide: SesionesService, useValue: {} },
                { provide: CampanaService, useValue: {} },
                { provide: RazaService, useValue: razaSvc },
                { provide: UserSettingsService, useValue: {} },
                { provide: MotorDesdeFichaService, useValue: motor },
                { provide: SubidaNivelPuertaService, useValue: new SubidaNivelPuertaService() },
            ],
        }).compileComponents();
        fixture = TestBed.createComponent(AnadirDgRacialesComponent);
        fixture.componentRef.setInput('idPersonaje', 5);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        return fixture.componentInstance;
    }

    it('sin una sesión de juego abierta no los añade: lo dice', async () => {
        const componente = await crear(null, 'Para añadir DG raciales hace falta una sesión de juego abierta: ábrela desde el historial.');
        expect(componente.error).toContain('hace falta una sesión de juego abierta');
        expect(motor.hidratar).not.toHaveBeenCalled();
    });

    it('si su raza no avanza, lo dice y solo se puede cerrar', async () => {
        const componente = await crear({ Nombre: 'Kragg', vd: 4, AvanceDgDisponible: null });
        expect(componente.error).toContain('Su raza no avanza por DG');
        expect(fixture.nativeElement.textContent).toContain('Cerrar');
        expect(fixture.nativeElement.querySelector('app-pasos-sesion')).toBeNull();
    });

    it('con sus DG máximos: sin pasos ni rejilla, el aviso y «Cerrar»', async () => {
        const componente = await crear({ Nombre: 'Kragg', vd: 7, AvanceDgDisponible: { ...disponible([]), dgs: 12 } });
        expect(componente.alMaximo).toBeTrue();
        const texto = fixture.nativeElement.textContent;
        expect(texto).toContain('Kragg ya tiene 12 DG, el máximo de su avance.');
        expect(texto).toContain('PNJ · VD 7');
        expect(fixture.nativeElement.querySelector('app-creacion-avance-dg')).toBeNull();
        expect(motor.hidratar).not.toHaveBeenCalled();
    });

    it('el paso «DG»: la rejilla por tamaño sin los de ahora; al elegir, lo que cambia, lo que elige después y los pasos', async () => {
        const componente = await crear({ Nombre: 'Kragg', vd: 4, Tamano_efectivo: { id: 5, nombre: 'Mediano' },
            AvanceDgDisponible: disponible([5, 6, 7, 8].map((d) => opcion(d))) });
        expect(motor.hidratar).toHaveBeenCalled();
        // Su raza de ahora: la mutada sobre su base sin avanzar (sin `momento`, la mutada del motor no se adquiere después).
        expect(razaSvc.getRazaSobreBase).toHaveBeenCalledWith(21, 417, null, null, null);
        const el: HTMLElement = fixture.nativeElement;
        expect(el.querySelector('.subida__cabecera')?.textContent).toContain('DG raciales · Sesión 3');
        expect(el.querySelector('.avance-dg__nota')?.textContent).toContain('Ahora: 4 DG · Mediano · VD 4');
        expect(Array.from(el.querySelectorAll('.avance-dg__tamano')).map((t) => t.textContent?.trim())).toEqual(['Mediano', 'Grande']);
        expect(el.querySelectorAll('.avance-dg__radio').length).toBe(4);
        expect(componente.puedeContinuarDgs).toBeFalse();

        await componente.elegir(8);
        fixture.detectChanges();
        expect(razaSvc.getRazaSobreBase).toHaveBeenCalledWith(21, 417, null, null, 8);
        expect(el.querySelector('.subida__titulo')?.textContent).toContain('Kragg pasa a 8 DG');
        expect(el.querySelector('.subida__px')?.textContent).toContain('PNJ · VD 4 → 6');
        expect(componente.filas.map((f) => f.etiqueta)).toContain('Tamaño');
        expect(componente.filas.find((f) => f.etiqueta === 'Valor de desafío')).toEqual(jasmine.objectContaining({ manual: '4', avanzado: '6' }));
        expect(componente.loQueElige).toEqual([
            { nombre: 'Puntos de golpe', valor: '4d8' },
            { nombre: '+1 a una característica', valor: 'a nivel 8' },
            { nombre: 'Dote', valor: '1' },
            { nombre: 'Puntos de habilidad', valor: '4' },
        ]);
        expect(el.querySelector('.comparacion-avance__tabla thead')?.textContent).toContain('Ahora · 4 DG');
        expect(el.querySelector('.comparacion-avance__tabla thead')?.textContent).toContain('Con 8 DG');
        expect(componente.pasos).toEqual(['dgs', 'incremento', 'pg', 'habilidades', 'dotes', 'resumen']);
        expect(componente.puedeContinuarDgs).toBeTrue();
    });

    it('si falla al calcular, el error en el sitio de la tabla y «Reintentar»', async () => {
        const componente = await crear({ Nombre: 'Kragg', vd: 4, AvanceDgDisponible: disponible([opcion(8)]) });
        razaSvc.getRazaSobreBase.and.rejectWith(new Error('sin red'));
        await componente.elegir(8);
        fixture.detectChanges();
        expect(componente.errorNueva).toBe('No se ha podido calcular el avance a 8 DG.');
        expect(fixture.nativeElement.querySelector('.comparacion-avance__error')?.textContent).toContain('Reintentar');
        expect(componente.puedeContinuarDgs).toBeFalse();
    });

    it('la que la mutación no admite no se puede elegir', async () => {
        const motivo = 'Con 8 DG, la raza base no cumple lo que pide «Nacido del Infierno»: tamaño mediano o menor.';
        const componente = await crear({ Nombre: 'Kragg', vd: 4, AvanceDgDisponible: disponible([opcion(6), opcion(8, { admitida: false, motivo })]) });
        const radios: HTMLInputElement[] = Array.from(fixture.nativeElement.querySelectorAll('.avance-dg__radio'));
        expect(radios.map((r) => r.disabled)).toEqual([false, true]);
        expect(fixture.nativeElement.querySelector('.avance-dg__motivo')?.textContent).toContain(motivo);
        await componente.elegir(8);
        expect(componente.puedeContinuarDgs).toBeFalse();
    });

    it('las opciones de `avanceDgDisponible`, con la forma de `Avance_dg` para el selector', () => {
        const avance = avanceDgDelSelector(disponible([opcion(7, { admitida: false, motivo: 'No.' })]));
        expect(avance.Dgs_base).toBe(4);
        expect(avance.Opciones).toEqual([{ Dgs: 7, Tamano: { Id: 6, Nombre: 'Grande' }, Vd: 6, Admitida: false, Motivo: 'No.' }]);
    });
});
