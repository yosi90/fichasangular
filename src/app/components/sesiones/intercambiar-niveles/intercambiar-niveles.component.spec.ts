import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Auth } from '@angular/fire/auth';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ArmaService } from 'src/app/services/arma.service';
import { ArmaduraService } from 'src/app/services/armadura.service';
import { CampanaService } from 'src/app/services/campana.service';
import { ClaseService } from 'src/app/services/clase.service';
import { ConjuroService } from 'src/app/services/conjuro.service';
import { ConjuroCatalogosService } from 'src/app/services/conjuro-catalogos.service';
import { EspecialService } from 'src/app/services/especial.service';
import { IncarnumService } from 'src/app/services/incarnum.service';
import { EquipoService } from 'src/app/services/equipo.service';
import { DisciplinaConjurosService } from 'src/app/services/disciplina-conjuros.service';
import { DominioService } from 'src/app/services/dominio.service';
import { DoteService } from 'src/app/services/dote.service';
import { EnemigoPredilectoService } from 'src/app/services/enemigo-predilecto.service';
import { EscuelaConjurosService } from 'src/app/services/escuela-conjuros.service';
import { GrupoArmaService } from 'src/app/services/grupo-arma.service';
import { GrupoArmaduraService } from 'src/app/services/grupo-armadura.service';
import { HabilidadService } from 'src/app/services/habilidad.service';
import { IdiomaService } from 'src/app/services/idioma.service';
import { NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { ManualService } from 'src/app/services/manual.service';
import { PersonajeService } from 'src/app/services/personaje.service';
import { PlantillaService } from 'src/app/services/plantilla.service';
import { RazaService } from 'src/app/services/raza.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { DeidadService } from 'src/app/services/deidad.service';
import { MonstruoService } from 'src/app/services/monstruo.service';
import { TipoCriaturaService } from 'src/app/services/tipo-criatura.service';
import { TrucoService } from 'src/app/services/truco.service';
import { SubtipoService } from 'src/app/services/subtipo.service';
import { UserSettingsService } from 'src/app/services/user-settings.service';
import Swal from 'sweetalert2';
import { intercambiosPosibles } from 'src/app/services/utils/intercambio-ex-clase';
import { IntercambiarNivelesComponent } from './intercambiar-niveles.component';

describe('IntercambiarNivelesComponent (intercambiar niveles de una ex clase, tanda 8f)', () => {
    let fixture: ComponentFixture<IntercambiarNivelesComponent>;
    let sesiones: jasmine.SpyObj<SesionesService>;

    const experiencia = (cambios: Record<string, unknown> = {}) => ({
        px: 70000, nivel: 12, pxNivelActual: 66000, pxSiguienteNivel: 78000, puedeSubir: false, nivelesPorSubir: 0,
        sesionAbierta: { numero: 3, titulo: 'Sesión 3' }, ...cambios,
    });

    const tabla = (n: number, especiales: Record<number, number> = {}) => Array.from({ length: n }, (_, i) => ({
        Nivel: i + 1, Ataque_base: `+${i + 1}`, Salvaciones: { Fortaleza: '+2', Reflejos: '+0', Voluntad: '+0' }, Dotes: [],
        Especiales: especiales[i + 1] ? [{ Especial: { Id: especiales[i + 1], Nombre: `Aptitud ${especiales[i + 1]}` }, Id_extra: null, Opcional: 0 }] : [],
    }));
    // La progresión épica del paladín y del guardia negro de rol_dev.
    const paladin: any = { Id: 11, Nombre: 'Paladín', Nivel_max_claseo: 20, Nivel_max_epico: 40, Dote_epica_cada: 3, Conjuros: {}, Desglose_niveles: tabla(20) };
    const guardia: any = {
        Id: 34, Nombre: 'Guardia negro', Nivel_max_claseo: 10, Nivel_max_epico: 40, Dote_epica_cada: 3, Conjuros: {}, Desglose_niveles: tabla(10, { 2: 60 }),
        Intercambio_ex_clase: [{ Clase_ex: { Id: 11, Nombre: 'Paladín' }, Nivel_ex: 11 }],
    };

    async function crear(historial: Record<string, unknown>): Promise<IntercambiarNivelesComponent> {
        sesiones = jasmine.createSpyObj<SesionesService>('SesionesService', ['historial', 'sesion', 'intercambiarNiveles']);
        sesiones.historial.and.resolveTo({ idPersonaje: 5, puedeApuntar: true, veNotas: true, sesiones: [], experiencia: experiencia(), ...historial } as any);
        await TestBed.configureTestingModule({
            imports: [IntercambiarNivelesComponent, NoopAnimationsModule],
            providers: [
                { provide: Auth, useValue: { currentUser: { uid: 'cuenta-a' } } },
                { provide: SesionesService, useValue: sesiones },
                { provide: PersonajeService, useValue: {} },
                { provide: UserSettingsService, useValue: {} },
                { provide: SubidaNivelPuertaService, useValue: new SubidaNivelPuertaService() },
                { provide: NavegacionRolService, useValue: new NavegacionRolService() },
                ...[CampanaService, ManualService, ClaseService, DoteService, ConjuroService, ConjuroCatalogosService, HabilidadService, IdiomaService, DominioService, RazaService,
                    PlantillaService, EscuelaConjurosService, DisciplinaConjurosService, EnemigoPredilectoService, ArmaService, ArmaduraService,
                    GrupoArmaService, GrupoArmaduraService, SubtipoService, DeidadService, MonstruoService, TipoCriaturaService, TrucoService, EquipoService, EspecialService, IncarnumService].map((provide) => ({ provide, useValue: {} })),
            ],
        }).compileComponents();
        fixture = TestBed.createComponent(IntercambiarNivelesComponent);
        fixture.componentRef.setInput('idPersonaje', 5);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        return fixture.componentInstance;
    }

    /** El paladín caído de 12.º nivel, ya cargado (sin la carga de la sesión). */
    function conPaladinCaido(componente: IntercambiarNivelesComponent, prerrequisitos: 'eligible' | 'blocked_failed' = 'eligible'): void {
        spyOn(componente.svc, 'claseDelCatalogo').and.callFake((id: any) => id === 11 ? paladin : id === 34 ? guardia : null);
        spyOn(componente.svc, 'evaluarClaseParaSeleccion').and.returnValue({ estado: prerrequisitos, razones: prerrequisitos === 'eligible' ? [] : ['Alineamiento maligno'], advertencias: [] });
        componente.error = '';
        componente.sesion = { numero: 3, version: 'v7' } as any;
        componente.pj = { Nombre: 'Caído', desgloseClases: [{ Id: 11, Nombre: 'Paladín', Nivel: 12, Ex: { Nombre: 'Ex paladín' } }] } as any;
        componente.entrada = {
            personaje: { ataqueBase: '+12/+7/+2', puntosGolpe: 90 }, caracteristicas: {},
            modificadores: { salvaciones: {} },
            colecciones: { clases: [{ idClase: 11, nivel: 12 }], dotes: [], especiales: [], dominios: [], conjurosConocidos: [] },
            niveles: Array.from({ length: 12 }, (_, i) => ({ idClase: 11, nivelClase: i + 1, pg: { tirada: 6, maximo: i === 0 }, elecciones: [] })),
        } as any;
        componente.posibles = intercambiosPosibles([paladin, guardia], componente.pj!.desgloseClases, { niveles: componente.entrada!.niveles });
        componente.elegirCambio('0');
    }

    it('sin una sesión de juego abierta no se apunta: dice que hay que abrirla', async () => {
        const componente = await crear({ experiencia: experiencia({ sesionAbierta: null }) });
        expect(componente.error).toContain('hace falta una sesión de juego abierta');
        expect(sesiones.sesion).not.toHaveBeenCalled();
    });

    it('por defecto intercambia todos los que puede y enseña lo que cambia', async () => {
        const componente = await crear({ experiencia: experiencia({ sesionAbierta: null }) });
        conPaladinCaido(componente);
        expect(componente.cuantos).toBe(10);
        expect(componente.impedimento).toBe('');
        expect(componente.filas[0]).toEqual({ que: 'Paladín', antes: '12', ahora: '2' });
        expect(componente.filas[1]).toEqual({ que: 'Guardia negro', antes: '—', ahora: '10' });
        expect(componente.filas).toContain({ que: 'Aptitudes que gana', antes: '—', ahora: 'Aptitud 60' });
        componente.elegirCuantos('40');
        expect(componente.cuantos).toBe(10);
        componente.elegirCuantos('3');
        expect(componente.filas[0].ahora).toBe('9');
    });

    it('si no cumple los prerrequisitos de la clase en la que entra, no se puede', async () => {
        const componente = await crear({ experiencia: experiencia({ sesionAbierta: null }) });
        conPaladinCaido(componente, 'blocked_failed');
        expect(componente.impedimento).toContain('Alineamiento maligno');
        expect(componente.puedeGuardar).toBeFalse();
    });

    it('al confirmar manda el cambio con la ficha y la versión de la sesión', async () => {
        const componente = await crear({ experiencia: experiencia({ sesionAbierta: null }) });
        conPaladinCaido(componente);
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        sesiones.intercambiarNiveles.and.resolveTo({} as any);
        const cerrar = jasmine.createSpy('alTerminar');
        componente.alTerminar = cerrar;
        componente.concepto = ' Cae en desgracia ';
        await componente.guardar();
        const [id, cuerpo] = sesiones.intercambiarNiveles.calls.mostRecent().args;
        expect(id).toBe(5);
        expect(cuerpo).toEqual(jasmine.objectContaining({ idClase: 34, idClaseEx: 11, niveles: 10, concepto: 'Cae en desgracia', version: 'v7' }));
        expect(cuerpo.ficha.colecciones!.clases).toEqual([{ idClase: 11, nivel: 2 }, { idClase: 34, nivel: 10 }]);
        expect(cerrar).toHaveBeenCalled();
    });
});
