import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { EquipoService } from 'src/app/services/equipo.service';
import { crearConsultaEncargo, crearEncargo, crearPoblacion } from 'src/testing/comercio';
import { EncargarComponent } from './encargar.component';

describe('EncargarComponent', () => {
    const espada = {
        id: 33, tipo: 'arma', elemento: { id: 12, nombre: 'espada larga' }, nombre: 'Espada larga', cantidad: 1, granCalidad: true, bonificadorMejora: 0,
        encantamientos: [], conjuro: null, material: null, encargo: null,
    };
    let tienda: any;
    let fixture: ComponentFixture<EncargarComponent>;
    let component: EncargarComponent;
    const raiz = () => fixture.nativeElement as HTMLElement;
    const accion = () => raiz().querySelector<HTMLButtonElement>('.comercio-accion')!;

    async function estable(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    async function mejorarLaEspada(): Promise<void> {
        component.elegirQue('mejora');
        component.elegirSuya(33);
        component.elegirMejora(1);
        await estable();
    }

    beforeEach(async () => {
        tienda = {
            poblacion: crearPoblacion(), idPersonaje: 129, nombre: 'Nerian', saldo: 5000, guardando: false, encargos: [], cerrar: () => undefined,
            datos: {
                idCampana: 7, esMaster: false, politica: {}, soloOficial: false,
                pj: () => ({ NEP: 5, Equipo: [espada, { ...espada, id: 34, encargo: { id: 1 } }] }),
            },
            comercio: {
                consultarEncargo: jasmine.createSpy('consultarEncargo').and.callFake(async () => crearConsultaEncargo()),
                conjuro: jasmine.createSpy('conjuro').and.resolveTo(
                    { puede: true, motivos: [], nombre: 'Curar heridas leves', precio: 10, nivelConjuro: 1, nivelLanzador: 1, loHace: null }),
            },
            catalogo: { articulos: async () => [], conjuros: async () => [{ Id: 5, Nombre: 'Curar heridas leves' }] },
            apuntar: jasmine.createSpy('apuntar').and.resolveTo({ hecho: true, error: '', campo: null }),
        };
        await TestBed.configureTestingModule({
            imports: [EncargarComponent], providers: [{ provide: EquipoService, useValue: { getEncantamientos: () => of([]) } }],
        }).compileComponents();
        fixture = TestBed.createComponent(EncargarComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('tienda', tienda);
        await estable();
    });

    it('de una mejora manda solo lo que cambia, y enseña las dos maneras de tenerla', async () => {
        // La que ya se está mejorando no se ofrece.
        expect(component.suyas.map((pieza) => pieza.id)).toEqual([33]);
        await mejorarLaEspada();

        expect(tienda.comercio.consultarEncargo.calls.mostRecent().args).toEqual([129, { idPersonajeEquipo: 33, pieza: { bonificadorMejora: 1 }, idPoblacion: 3 }]);
        const opciones = Array.from(raiz().querySelectorAll('.encargar__opcion')).map((o) => o.textContent!.replace(/\s+/g, ' ').trim());
        expect(opciones[0]).toMatch(/^Se la hacen aquí ?2\.?000 po ?2 días$/);
        expect(opciones[1]).toMatch(/^La hace Nerian ?1\.?000 po ?80 PX · 2 días$/);
        expect(raiz().textContent).toContain('El día 9');

        accion().click();
        await estable();
        expect(tienda.apuntar).toHaveBeenCalledOnceWith(
            { tipo: 'encargo', quien: 'poblacion', idPersonajeEquipo: 33, pieza: { bonificadorMejora: 1 }, idPoblacion: 3 }, 'Espada larga +1: se recoge desde el día 9.');
        expect(component.idPieza).toBeNull();
    });

    it('si allí no pueden y él sí, sale elegido él; lo que no se puede, solo lo permite el máster', async () => {
        const consulta = crearConsultaEncargo();
        consulta.poblacion = { ...consulta.poblacion!, puede: false, motivos: [{ codigo: 'sin_dote', mensaje: 'No hay nadie con «Fabricar armas».', loPermiteElMaster: true }] };
        tienda.comercio.consultarEncargo.and.resolveTo(consulta);
        await mejorarLaEspada();

        expect(component.quien).toBe('personaje');
        expect(accion().textContent!.trim()).toBe('Hacerla');
        expect(raiz().textContent).toContain('80 PX sin bajar de nivel');
        expect(raiz().textContent).toContain('Tiene 10.080');

        component.quien = 'poblacion';
        expect(component.motivos).toBe('No hay nadie con «Fabricar armas».');
        expect(component.puedeEncargar).toBeFalse();

        tienda.datos.esMaster = true;
        expect([component.puedeEncargar, component.textoEncargar]).toEqual([true, 'Permitirlo y encargar']);
        await component.encargar();
        expect(tienda.apuntar.calls.mostRecent().args[0].permitir).toBeTrue();
    });

    it('lo que la API no puede comprobar lo confirma el máster, no el jugador', async () => {
        const consulta = crearConsultaEncargo({ poblacion: null });
        consulta.personaje.aComprobar = 'El creador debe ser un elfo';
        tienda.comercio.consultarEncargo.and.resolveTo(consulta);
        tienda.poblacion = null;
        await mejorarLaEspada();
        expect(raiz().textContent).toContain('Lo confirma tu máster');
        expect(raiz().textContent).toContain('el grupo tiene que estar en una población');
        expect(accion().disabled).toBeTrue();

        tienda.datos.esMaster = true;
        expect(component.puedeEncargar).toBeFalse();
        component.cumpleCondicion = true;
        await component.encargar();
        expect(tienda.apuntar).toHaveBeenCalledOnceWith(
            { tipo: 'encargo', quien: 'personaje', idPersonajeEquipo: 33, pieza: { bonificadorMejora: 1 }, cumpleCondicion: true }, jasmine.any(String));
    });

    it('un motivo de la API se dice sin «Reintentar»; un fallo, con él', async () => {
        tienda.comercio.consultarEncargo.and.rejectWith(new ProfileApiError('Solo se encanta lo que es de gran calidad.', 'no_es_gran_calidad', 400));
        await mejorarLaEspada();
        expect(raiz().textContent).toContain('Solo se encanta lo que es de gran calidad.');
        expect(raiz().textContent).not.toContain('Reintentar');

        tienda.comercio.consultarEncargo.and.rejectWith(new ProfileApiError('Sin conexión.', '', 0));
        component.elegirMejora(2);
        await estable();
        expect(raiz().textContent).toContain('Reintentar');
    });

    it('un conjuro: pregunta lo que cobran y lo paga', async () => {
        component.elegirQue('conjuro');
        component.elegirConjuro(5);
        await estable();
        expect(tienda.comercio.conjuro).toHaveBeenCalledOnceWith(7, 3, 5, null);
        expect(raiz().textContent).toContain('No cambia la ficha.');
        accion().click();
        await estable();
        expect(tienda.apuntar).toHaveBeenCalledOnceWith({ tipo: 'conjuro_lanzado', idPoblacion: 3, idConjuro: 5 }, 'Le han lanzado Curar heridas leves.');
    });

    it('sin buscar se ven las aptitudes más baratas de la Guía del Dungeon Master, no las primeras del abecedario', () => {
        const de = (Id: number, Nombre: string, manual: string, Modificador = 1) => ({ Id, Nombre, Modificador, Coste: 0, Manual: { Id: 1, Nombre: manual, Pagina: 1 }, Aptitudes_previas: [] }) as any;
        const guia = Array.from({ length: 13 }, (_, i) => de(100 + i, `Guía ${i}`, 'Guía del Dungeon Master', i === 0 ? 5 : 1));
        spyOnProperty(component, 'admite').and.returnValue([de(1, 'Abofeteadora', 'El arcano completo'), ...guia]);
        expect(component.aLaVista.map((a) => a.Nombre)).toEqual(guia.slice(1).map((a) => a.Nombre));
        component.aptitudes = [guia[0]];
        expect(component.aLaVista).toContain(guia[0]);
        component.verTodas = true;
        expect(component.aLaVista.length).toBe(14);
    });

    it('si no se leen los conjuros, lo dice y «Reintentar» los vuelve a pedir', async () => {
        const conjuros = tienda.catalogo.conjuros;
        tienda.catalogo.conjuros = async () => { throw new Error('sin red'); };
        component.elegirQue('conjuro');
        await estable();
        expect(raiz().querySelector('.comercio-error')?.textContent).toContain('No se han podido leer los conjuros.');
        tienda.catalogo.conjuros = conjuros;
        raiz().querySelector<HTMLButtonElement>('.comercio-error button')!.click();
        await estable();
        expect(raiz().querySelector('.comercio-error')).toBeNull();
        expect(component.opcionesConjuros.map((o) => o.nombre)).toEqual(['Curar heridas leves']);
    });

    it('el jugador recoge lo que está listo; el máster, también antes de tiempo', async () => {
        const pendiente = crearEncargo();
        expect(component.puedeRecoger(pendiente)).toBeFalse();
        expect(component.puedeRecoger({ ...pendiente, listo: true })).toBeTrue();
        await component.recoger({ ...pendiente, listo: true });
        expect(tienda.apuntar.calls.mostRecent().args).toEqual([{ tipo: 'encargo_recogido', idEncargo: 9 }, 'Recogido: Espada larga +1.']);

        tienda.datos.esMaster = true;
        await component.recoger(pendiente);
        expect(tienda.apuntar.calls.mostRecent().args[0]).toEqual({ tipo: 'encargo_recogido', idEncargo: 9, permitir: true });
    });
});
