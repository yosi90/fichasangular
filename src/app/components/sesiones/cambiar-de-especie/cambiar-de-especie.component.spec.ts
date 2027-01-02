import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ViaDeEspecie } from 'src/app/interfaces/sesiones';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { CampanaService } from 'src/app/services/campana.service';
import { RazaService } from 'src/app/services/raza.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SolicitudDeSesion, SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { CambiarDeEspecieComponent, costeSinCuenta } from './cambiar-de-especie.component';

const via = (mas: Partial<ViaDeEspecie>, cuesta: Partial<ViaDeEspecie['cuesta']> = {}): ViaDeEspecie => ({
    clave: 'via_a', nombre: 'Con un deseo', raza: null, traeDoteYPuntosDeLaRaza: false, conservaPredilectas: false, caracteristicasMedias: true, manual: 'Un manual', pagina: '150',
    ...mas, cuesta: { po: 0, poPorNep: 0, nivelDeLanzadorMinimo: 0, paga: '', pxMinimos: 0, ...cuesta },
});
const VIAS = [
    via({}, { po: 500 }),
    via({ clave: 'via_b', nombre: 'Con un rito', raza: { id: 40, nombre: 'Escamoso' }, caracteristicasMedias: false, conservaPredilectas: true }),
    via({ clave: 'via_c', nombre: 'Olvidando' }, { paga: 'niveles', poPorNep: 1000, nivelDeLanzadorMinimo: 7 }),
];
const PJ = {
    Id: 5, Nombre: 'Tordek', tipo: 'pj', Oficial: true, Nivel_personaje: 6, Raza: { Id: 7, Nombre: 'Elfo' }, Dinero: { po: 600 }, IdCampana: 0,
    Habilidades: [{ Id: 1, Nombre: 'Trepar', Rangos: 4, Clasea: true }, { Id: 2, Nombre: 'Nadar', Rangos: 2, Clasea: false }, { Id: 3, Nombre: 'Mía', Rangos: 3, Clasea: true, Custom: true }],
};
const CAMBIO = {
    raza: { id: 8, nombre: 'Orco' }, era: { id: 7, nombre: 'Elfo' }, nepAntes: 6, nepDespues: 7, pxAntes: 15000, pxDespues: 15000,
    coste: { px: 0, po: 500, poCoste: 500, niveles: 0, poPagadasPorOtro: false } as any, porElegir: { dotes: 1, puntosDeHabilidad: 4 },
    dotesSinPrerrequisitos: ['Hendedura'], avisos: ['Su equipo sigue siendo del tamaño que tenía.'],
};
const falta = (...faltan: Record<string, unknown>[]): ProfileApiError => new ProfileApiError('Falta algo.', 'cuerpo_sin_calcular', 409, undefined, undefined, faltan);

describe('CambiarDeEspecieComponent', () => {
    let fixture: ComponentFixture<CambiarDeEspecieComponent>;
    let component: CambiarDeEspecieComponent;
    let sesiones: jasmine.SpyObj<SesionesService>;
    let terminar: jasmine.Spy;
    let hechas: number[];
    let pedidas: SolicitudDeSesion[];
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const enviar = (): HTMLButtonElement => elemento().querySelector('button[type=submit]') as HTMLButtonElement;
    const pedido = (): any => sesiones.cambiarDeEspecie.calls.mostRecent().args[1];
    const pintar = async (): Promise<void> => {
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    };
    const elegir = async (clave: string, raza = 0): Promise<void> => {
        component.clave = clave;
        component.idRaza = raza;
        component.alElegir();
        await pintar();
    };

    beforeEach(async () => {
        sesiones = jasmine.createSpyObj<SesionesService>('SesionesService', ['viasDeEspecie', 'cambiarDeEspecie']);
        sesiones.viasDeEspecie.and.resolveTo(VIAS);
        sesiones.cambiarDeEspecie.and.resolveTo(CAMBIO);
        const puerta = new SubidaNivelPuertaService();
        hechas = [];
        pedidas = [];
        puerta.subidasHechas$.subscribe((id) => hechas.push(id));
        puerta.solicitudes$.subscribe((s) => pedidas.push(s));
        await TestBed.configureTestingModule({
            imports: [CambiarDeEspecieComponent],
            providers: [{ provide: SesionesService, useValue: sesiones }, { provide: SubidaNivelPuertaService, useValue: puerta }, { provide: CampanaService, useValue: {} },
                { provide: RazaService, useValue: { getRazas: () => of([{ Id: 7, Nombre: 'Elfo' }, { Id: 8, Nombre: 'Orco' }, { Id: 31, Nombre: 'Vampiro', Mutada: true }]) } }],
        }).compileComponents();
    });

    async function crear(entradas: Record<string, unknown> = {}): Promise<void> {
        terminar = jasmine.createSpy('alTerminar');
        fixture = TestBed.createComponent(CambiarDeEspecieComponent);
        component = fixture.componentInstance;
        for (const [clave, valor] of Object.entries({ pj: PJ, version: 'aa', alTerminar: terminar, ...entradas }))
            fixture.componentRef.setInput(clave, valor);
        await pintar();
    }

    it('la forma y la raza, sin la suya ni las que no dan un cuerpo; con las po que cuesta y, al acabar, lo que ha cambiado', async () => {
        await crear();
        expect(component.razas.map((r) => r.Nombre)).toEqual(['Orco']);
        expect(enviar().disabled).toBeTrue();
        await elegir('via_a', 8);
        expect(elemento().textContent).toContain('Un manual, pág. 150');
        expect(enviar().disabled).toBeFalse();
        enviar().click();
        await pintar();
        expect(pedido()).toEqual({ version: 'aa', cuerpo: { via: 'via_a', raza: 8 } });
        expect(hechas).toEqual([5]);
        const lineas = Array.from(elemento().querySelectorAll('li')).map((li) => li.textContent!.trim());
        expect(elemento().querySelector('.historial__titulo')!.textContent).toBe('Elfo → Orco');
        expect(lineas).toEqual(['NEP 6 → 7', 'Paga 500 po', 'Le queda por elegir en su ficha: 1 dote y 4 puntos de habilidad', 'Ya no cumple los prerrequisitos de Hendedura',
            'Su equipo sigue siendo del tamaño que tenía.']);
        elemento().querySelector('button')!.click();
        expect(terminar).toHaveBeenCalled();
    });

    it('sin po bastantes no se puede, salvo que las pague otro; la de una sola raza no la manda', async () => {
        await crear({ pj: { ...PJ, Dinero: { po: 10 } } });
        await elegir('via_a', 8);
        expect(enviar().disabled).toBeTrue();
        component.poPagadasPorOtro = true;
        component.sinAjusteDeNivel = true;
        await pintar();
        await component.guardar();
        expect(pedido()).toEqual({ version: 'aa', cuerpo: { via: 'via_a', raza: 8, sinAjusteDeNivel: true }, poPagadasPorOtro: true });
        component.hecho = null;
        component.sinAjusteDeNivel = false;
        await elegir('via_b');
        expect(elemento().querySelector('.especie__unica')!.textContent).toBe('Escamoso');
        await component.guardar();
        expect(pedido()).toEqual({ version: 'aa', cuerpo: { via: 'via_b' } });
    });

    it('los niveles se pierden en su pestaña y se descuentan al volver; hasta entonces no se puede', async () => {
        await crear();
        expect(costeSinCuenta(VIAS[2])).toEqual(['Tantos niveles como el NEP de la raza', '1000 po por nivel de lanzador (7 como mínimo) y por NEP de la raza']);
        await elegir('via_c', 8);
        sesiones.cambiarDeEspecie.and.rejectWith(falta({ que: 'niveles', texto: 'Faltan', niveles: 2, lleva: 0 }, { que: 'dotes', texto: 'Deja', cuantas: 1 }));
        await component.guardar();
        await pintar();
        const leyendas = (): string[] => Array.from(elemento().querySelectorAll('legend')).map((l) => l.textContent!.trim());
        expect(leyendas()).toEqual(['Antes tiene que perder 2 niveles']);
        expect(enviar().disabled).toBeTrue();
        (elemento().querySelector('app-preguntas-del-cuerpo button') as HTMLButtonElement).click();
        expect(pedidas).toEqual([{ idPersonaje: 5, modo: 'perdida', destino: { causa: 'especie' } }]);
        fixture.componentRef.setInput('pj', { ...PJ, Nivel_personaje: 5 });
        await pintar();
        expect(leyendas()).toEqual(['Antes tiene que perder 1 nivel']);
        expect(elemento().textContent).toContain('Ya ha perdido 1.');
        fixture.componentRef.setInput('pj', { ...PJ, Nivel_personaje: 4 });
        await pintar();
        expect(leyendas()).toEqual([]);
        expect(enviar().disabled).toBeFalse();
    });

    it('lo que pide la API se contesta y va en la misma petición; lo que no vuelve a pedir se conserva; cabe en 320 px', async () => {
        await crear();
        elemento().style.cssText = 'display:block;width:320px';
        await elegir('via_a', 8);
        sesiones.cambiarDeEspecie.and.rejectWith(falta(
            { que: 'tiradas', texto: 'Sus dados', dados: 2, caras: 8 }, { que: 'pg', texto: 'Los que pierde', dados: 2, caras: 6 },
            { que: 'rangos', texto: 'Deja rangos', puntos: 3 }, { que: 'rasgos', texto: 'Sus rasgos', rasgos: [{ id: 41, nombre: 'Alas', grupo: 1 }, { id: 42, nombre: 'Cola', grupo: 1 }] }));
        await component.guardar();
        await pintar();
        expect(component.error).toBe('');
        expect(enviar().disabled).toBeTrue();
        expect(elemento().scrollWidth).toBeLessThanOrEqual(320);
        const p = component.preguntas;
        expect(p.rangos.map((r) => [r.nombre, r.coste])).toEqual([['Nadar', 2], ['Trepar', 1]]);
        p.dados = { tiradas: [[5, 3]], elegida: 0 } as any;
        p.deSusDados = [4, 7];
        p.rangos[0].quitados = 1;
        p.rangos[1].quitados = 1;
        p.elegirRasgo(p.grupos[0], 41, true);
        p.elegirRasgo(p.grupos[0], 42, true);
        expect(p.contestadas).withContext('un 7 no cabe en un d6').toBeFalse();
        p.deSusDados = [4, 6];
        expect(p.contestadas).toBeTrue();
        sesiones.cambiarDeEspecie.and.rejectWith(falta({ que: 'pg', texto: 'Los que pierde', dados: 1, caras: 6 }));
        await component.guardar();
        expect(pedido()).toEqual({
            version: 'aa', cuerpo: { via: 'via_a', raza: 8, rasgos: [42] }, pg: { tiradas: [5, 3], deSusDados: [4, 6] },
            deja: { rangos: [{ idHabilidad: 2, rangos: 1 }, { idHabilidad: 1, rangos: 1 }] },
        });
        expect(p.faltan.map((f) => f.que)).toEqual(['tiradas', 'rangos', 'rasgos', 'pg']);
        expect(p.deSusDados).toEqual([null]);

        // Con otra raza, lo de antes ya no vale.
        await elegir('via_a', 8);
        expect(p.faltan).toEqual([]);
    });

    it('lo que no se puede calcular y los demás errores se dicen', async () => {
        await crear();
        await elegir('via_a', 8);
        sesiones.cambiarDeEspecie.and.rejectWith(falta({ que: 'edad', texto: 'Su raza no dice sus edades.' }));
        await component.guardar();
        await pintar();
        expect(elemento().textContent).toContain('Su raza no dice sus edades.');
        expect(enviar().disabled).toBeTrue();
        await elegir('via_a', 8);
        sesiones.cambiarDeEspecie.and.rejectWith(new ProfileApiError('Así no puede cambiar.', 'cuerpo_via_no_vale', 409));
        await component.guardar();
        await pintar();
        expect(elemento().querySelector('[role=alert]')!.textContent).toBe('Así no puede cambiar.');
        expect(hechas).toEqual([]);
    });

    it('desde un cambio pendiente, su forma y su raza puestas y sin contar las po, que dice la API si cobra', async () => {
        await crear({ pj: { ...PJ, Dinero: { po: 0 } }, pedida: { via: { clave: 'via_a', nombre: 'Con un deseo' }, raza: { id: 50, nombre: 'Trol' }, causa: 'Un genio' } });
        expect(Array.from(elemento().querySelectorAll('select')).every((s) => s.disabled)).toBeTrue();
        expect(elemento().textContent).toContain('500 po; si fue un deseo de la partida, no se cobran');
        enviar().click();
        await pintar();
        expect(pedido()).toEqual({ version: 'aa', cuerpo: { via: 'via_a', raza: 50 }, concepto: 'Un genio' });
    });
});
