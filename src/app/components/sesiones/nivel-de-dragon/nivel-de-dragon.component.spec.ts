import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Auth } from '@angular/fire/auth';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { CampanaService } from 'src/app/services/campana.service';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { RazaService } from 'src/app/services/raza.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { UserSettingsService } from 'src/app/services/user-settings.service';
import { NivelDeDragonComponent } from './nivel-de-dragon.component';

describe('NivelDeDragonComponent (el nivel de dragón, dragones tanda 6)', () => {
    let fixture: ComponentFixture<NivelDeDragonComponent>;
    let motor: jasmine.SpyObj<MotorDesdeFichaService>;

    const experiencia = { px: 105000, nivel: 15, pxNivelActual: 105000, pxSiguienteNivel: 120000, puedeSubir: true, nivelesPorSubir: 1,
        sesionAbierta: { numero: 3, titulo: 'Sesión 3' } };
    const nivelDeDragon = (pendiente: boolean) => ({
        pendiente, idPasoEdad: 3241, edad: 6, categoria: { Id: 2, Nombre: 'Muy joven' }, orden: 2, dgs: 11, dgsNuevos: 1, dado: 12,
        ajusteNivel: 5, jugable: true, vd: 5, cambiaDeCategoria: true,
    });

    /** El componente con la carga de la sesión simulada: `pj`, la ficha de la sesión (sin ella, el error de `cargarSesionDeJuego`). */
    async function crear(pj: Record<string, unknown> | null, error = ''): Promise<NivelDeDragonComponent> {
        motor = jasmine.createSpyObj<MotorDesdeFichaService>('MotorDesdeFichaService', ['cargarSesionDeJuego', 'hidratar', 'cuerpoDelMotor']);
        motor.cargarSesionDeJuego.and.callFake(async (_svc, _id, _sigue, _frases, opciones) => {
            opciones?.alLeer?.({ experiencia } as any);
            if (!pj)
                throw new Error(error);
            return { historial: {} as any, cargada: { sesion: { numero: 3, version: 'v' }, entrada: { personaje: { idRaza: 873, idPasoEdad: 3240 } }, pj } as any };
        });
        await TestBed.configureTestingModule({
            imports: [NivelDeDragonComponent, NoopAnimationsModule],
            providers: [
                { provide: Auth, useValue: { currentUser: { uid: 'cuenta-a' } } },
                { provide: SesionesService, useValue: {} },
                { provide: CampanaService, useValue: {} },
                { provide: RazaService, useValue: {} },
                { provide: UserSettingsService, useValue: {} },
                { provide: MotorDesdeFichaService, useValue: motor },
                { provide: SubidaNivelPuertaService, useValue: new SubidaNivelPuertaService() },
            ],
        }).compileComponents();
        fixture = TestBed.createComponent(NivelDeDragonComponent);
        fixture.componentRef.setInput('idPersonaje', 5);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        return fixture.componentInstance;
    }

    it('sin una sesión de juego abierta no lo sube: lo dice', async () => {
        const componente = await crear(null, 'Para subir de nivel hace falta una sesión de juego abierta: ábrela desde el historial.');
        expect(componente.error).toContain('hace falta una sesión de juego abierta');
        expect(fixture.nativeElement.textContent).toContain('hace falta una sesión de juego abierta');
        expect(motor.hidratar).not.toHaveBeenCalled();
    });

    it('si aún no tiene la edad del paso siguiente, dice cuándo y que el cumpleaños lo apunta el máster', async () => {
        const componente = await crear({ Nombre: 'Kano', CategoriaEdad: { ajusteNivel: 5, nivelDeDragon: nivelDeDragon(false) } });
        expect(componente.error).toBe('Aún no le toca un nivel de dragón: llega a los 6 años. El máster apunta su cumpleaños en la sesión.');
        expect(motor.hidratar).not.toHaveBeenCalled();
    });

    it('sin más pasos (un PJ en su última edad jugable), sus niveles son de clase', async () => {
        const componente = await crear({ Nombre: 'Kano', CategoriaEdad: { ajusteNivel: 5, nivelDeDragon: null } });
        expect(componente.error).toContain('sus niveles siguientes son de clase');
        expect(fixture.nativeElement.textContent).toContain('Cerrar');
    });

    it('la cabecera dice sus PX y su NEP, y tira una vez todos sus DG nuevos con el dado de su tipo', async () => {
        const componente: any = await crear(null, 'x');
        componente.nivel = nivelDeDragon(true);
        componente.pj = { CategoriaEdad: { ajusteNivel: 5 } };
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('.subida__cabecera')?.textContent).toContain('105.000 PX · NEP 15 → 16');
        spyOn(componente, 'calcularPg');
        spyOn(crypto, 'getRandomValues').and.callFake(<T extends ArrayBufferView | null>(destino: T): T => {
            (destino as unknown as Uint32Array)[0] = 8;
            return destino;
        });
        componente.tiradasPermitidas = 1;
        componente.entrada = { personaje: { puntosGolpe: 90 } };
        componente.cargando = false;
        fixture.detectChanges();
        // La tirada es la común de la plantilla y del nivel de dragón (`app-tirada-de-dgs`), con su dado: 1d12.
        const tirar: HTMLButtonElement = fixture.nativeElement.querySelector('app-tirada-de-dgs button');
        expect(tirar.textContent).toContain('Tirar 1d12');
        tirar.click();
        tirar.click();
        expect(componente.tiradas).toEqual({ tiradas: [[9]], elegida: 0 });
        expect(componente.calcularPg).toHaveBeenCalledTimes(1);
        expect(componente.puedeSeguirPg).toBeTrue();
    });
});
