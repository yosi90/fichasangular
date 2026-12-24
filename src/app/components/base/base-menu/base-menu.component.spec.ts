import { NO_ERRORS_SCHEMA } from '@angular/core';
import { CdkMenuModule } from '@angular/cdk/menu';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { MisCampanasService } from 'src/app/services/mis-campanas.service';
import { UserProfileNavigationService } from 'src/app/services/user-profile-navigation.service';
import { UserService } from 'src/app/services/user.service';
import { BaseMenuComponent } from './base-menu.component';
import { ListadoComponent } from '../../shared/listado/listado.component';
import { EDICIONES_CATALOGO, INSERCIONES_CATALOGO, TIPOS_EDICION, tieneInsercion, tipoEdicionDeListado } from 'src/app/services/utils/catalogos-editables';
import { CATALOGOS_PRINCIPALES } from 'src/app/services/utils/catalogos-del-menu';

/** Los listados que abren las opciones de «Otros» de una sección, en orden. */
function emitidas(emitSpy: jasmine.Spy, component: BaseMenuComponent, seccion: 'insertar' | 'modificar' | 'detalles'): string[] {
    emitSpy.calls.reset();
    component.gruposOtros[seccion].flatMap(grupo => grupo.opciones).forEach(opcion => opcion.abrir());
    return emitSpy.calls.allArgs().map(([evento]) => evento.tipo);
}

describe('BaseMenuComponent', () => {
    let canCreateRazas: boolean;
    let permissions: Record<string, boolean>;
    let component: BaseMenuComponent;
    let logueado: boolean;
    let userSvc: any;

    beforeEach(() => {
        canCreateRazas = true;
        permissions = {};
        logueado = false;
        userSvc = {
            Usuario: { nombre: '', correo: '', permisos: 0 },
            get IsLoggedIn() {
                return logueado;
            },
            isLoggedIn$: new Subject<boolean>(),
            entrar: jasmine.createSpy('entrar').and.resolveTo(true),
            can: jasmine.createSpy().and.callFake((resource: string, action: string) => {
                if (resource === 'razas' && action === 'create')
                    return canCreateRazas;
                return permissions[`${resource}:${action}`] === true;
            }),
            getPermissionDeniedMessage: jasmine.createSpy().and.returnValue('Sin permisos suficientes.'),
            logOut: jasmine.createSpy(),
        };
        component = new BaseMenuComponent(userSvc as any, {} as any);
        component.primero = { expanded: true, close: jasmine.createSpy() } as any;
        component.segundo = { expanded: false, close: jasmine.createSpy() } as any;
        component.tercero = { expanded: false, close: jasmine.createSpy() } as any;
        component.cuarto = { expanded: false, close: jasmine.createSpy() } as any;
    });

    it('abre la insercion de razas desde el menu principal', () => {
        const emitSpy = spyOn(component.ListadoTab, 'emit');

        component.abrirOperacion('razas', 'insertar');

        expect(emitSpy).toHaveBeenCalledOnceWith({ tipo: 'razas', operacion: 'insertar' });
        expect(component.primero.close).toHaveBeenCalled();
    });

    it('los seis principales salen de CATALOGOS_PRINCIPALES, en singular, con su icono, su permiso y lo que abren', () => {
        const emitSpy = spyOn(component.ListadoTab, 'emit');
        for (const seccion of ['insertar', 'modificar', 'detalles'] as const) {
            expect(component.principales[seccion].map((opcion) => opcion.etiqueta)).withContext(seccion)
                .toEqual(['Raza', 'Clase', 'Dote', 'Conjuro', 'Monstruo', 'Plantilla']);
            expect(component.principales[seccion].map((opcion) => opcion.tipo)).withContext(seccion)
                .toEqual(['raza', 'clase', 'dote', 'conjuro', 'monstruo', 'plantilla']);
        }
        expect(component.principales.insertar.map((opcion) => opcion.etiqueta))
            .toEqual(CATALOGOS_PRINCIPALES.map((catalogo) => catalogo.singular));

        canCreateRazas = false;
        expect(component.principales.insertar[0].habilitada()).toBeFalse();
        component.principales.insertar[0].abrir();
        expect(emitSpy).not.toHaveBeenCalled();
        expect(component.principales.detalles[0].habilitada()).toBeTrue();
        component.principales.detalles[0].abrir();
        expect(emitSpy).toHaveBeenCalledOnceWith({ tipo: 'razas', operacion: 'detalles' });

        emitSpy.calls.reset();
        permissions['dotes:create'] = true;
        component.principales.modificar[2].abrir();
        expect(emitSpy).toHaveBeenCalledOnceWith({ tipo: 'dotes', operacion: 'modificar' });
    });

    it('la entrada «Dados» abre su pestaña por el bus de pestañas y cierra el cajón', () => {
        const navegacion = { abrir: jasmine.createSpy('abrir') };
        const marco = { cerrarMenu: jasmine.createSpy('cerrarMenu') };
        const conDados = new BaseMenuComponent(userSvc as any, {} as any, marco as any, navegacion as any);
        for (const panel of ['primero', 'segundo', 'tercero', 'cuarto'] as const)
            conDados[panel] = { expanded: false, close: jasmine.createSpy() } as any;

        conDados.abrirDados();

        expect(navegacion.abrir).toHaveBeenCalledOnceWith({ clase: 'dados' });
        expect(marco.cerrarMenu).toHaveBeenCalled();
    });

    it('no abre la insercion de razas sin permiso create', () => {
        canCreateRazas = false;
        const emitSpy = spyOn(component.ListadoTab, 'emit');

        component.abrirOperacion('razas', 'insertar');

        expect(emitSpy).not.toHaveBeenCalled();
    });

    it('abre el acceso de Yosiftware al intentar crear personaje como invitado', () => {
        const emitSpy = spyOn(component.NuevoPersonajeTab, 'emit');

        component.AbrirNuevoPersonaje();

        expect(userSvc.entrar).toHaveBeenCalled();
        expect(emitSpy).not.toHaveBeenCalled();
    });

    it('abre nuevo personaje si el usuario autenticado puede crear personajes', () => {
        userSvc.Usuario = { nombre: 'Aldric', correo: '', permisos: 0 };
        logueado = true;
        permissions['personajes:create'] = true;
        const emitSpy = spyOn(component.NuevoPersonajeTab, 'emit');

        component.AbrirNuevoPersonaje();

        expect(userSvc.entrar).not.toHaveBeenCalled();
        expect(emitSpy).toHaveBeenCalled();
    });

    it('mantiene bloqueado nuevo personaje para usuario autenticado sin permiso', () => {
        userSvc.Usuario = { nombre: 'Aldric', correo: 'aldric@test.com', permisos: 0 };
        logueado = true;
        const emitSpy = spyOn(component.NuevoPersonajeTab, 'emit');

        component.AbrirNuevoPersonaje();

        expect(userSvc.entrar).not.toHaveBeenCalled();
        expect(emitSpy).not.toHaveBeenCalled();
        expect(component.nuevoPersonajeDeshabilitado).toBeTrue();
    });

    it('detecta cuando Otros no tiene opciones accionables', () => {
        canCreateRazas = false;

        expect(component.tieneOpcionesOtros('insertar')).toBeFalse();
        expect(component.tieneOpcionesOtros('modificar')).toBeFalse();

        permissions['armas:create'] = true;
        permissions['armaduras:create'] = true;

        expect(component.tieneOpcionesOtros('insertar')).toBeTrue();
        expect(component.tieneOpcionesOtros('modificar')).toBeTrue();
        expect(component.tieneOpcionesOtros('detalles')).toBeTrue();
    });

    it('abre la inserción de raciales con permiso de creación de razas', () => {
        const emitSpy = spyOn(component.ListadoTab, 'emit');

        component.abrirOperacion('raciales', 'insertar');

        expect(emitSpy).toHaveBeenCalledOnceWith({ tipo: 'raciales', operacion: 'insertar' });
        expect(component.primero.close).toHaveBeenCalled();
    });

    it('no abre la inserción de raciales sin razas.create', () => {
        canCreateRazas = false;
        const emitSpy = spyOn(component.ListadoTab, 'emit');

        component.abrirOperacion('raciales', 'insertar');

        expect(emitSpy).not.toHaveBeenCalled();
    });

    it('abre la modificación de raciales con el permiso de creación de razas (el que pide la API para modificar)', () => {
        const emitSpy = spyOn(component.ListadoTab, 'emit');

        component.abrirOperacion('raciales', 'modificar');

        expect(emitSpy).toHaveBeenCalledOnceWith({ tipo: 'raciales', operacion: 'modificar' });
        expect(component.primero.close).toHaveBeenCalled();
    });

    it('no abre la modificación de raciales sin razas.create', () => {
        canCreateRazas = false;
        const emitSpy = spyOn(component.ListadoTab, 'emit');

        component.abrirOperacion('raciales', 'modificar');

        expect(emitSpy).not.toHaveBeenCalled();
    });

    it('ofrece los mismos grupos de «Otros» en Insertar, Modificar y Detalles', () => {
        const titulos = (seccion: 'insertar' | 'modificar' | 'detalles') => component.gruposOtros[seccion].map(grupo => grupo.titulo);

        expect(titulos('insertar')).toEqual(['Equipo', 'Rasgos y aptitudes', 'Criaturas y mundo']);
        expect(titulos('modificar')).toEqual(titulos('insertar'));
        expect(titulos('detalles')).toEqual(titulos('insertar'));
        expect(component.gruposOtros.detalles[0].opciones.map(opcion => opcion.etiqueta)).toEqual([
            'Armas', 'Armaduras y escudos', 'Munición', 'Materiales especiales',
            'Aptitudes de armas y armaduras', 'Objetos', 'Conjuntos de objetos',
        ]);
    });

    it('las crisoles de almas y los chakras van en «Rasgos y aptitudes» de los tres menús (Magic of Incarnum)', () => {
        for (const seccion of ['insertar', 'modificar', 'detalles'] as const) {
            const rasgos = component.gruposOtros[seccion].find((grupo) => grupo.id === 'rasgos')!;
            expect(rasgos.opciones.map((opcion) => opcion.etiqueta)).toEqual(jasmine.arrayContaining(['Crisoles de almas', 'Chakras']));
            expect(rasgos.opciones.length).toBeLessThanOrEqual(8);
        }
        const emitSpy = spyOn(component.ListadoTab, 'emit');
        component.gruposOtros.detalles.find((grupo) => grupo.id === 'rasgos')!.opciones
            .find((opcion) => opcion.etiqueta === 'Crisoles de almas')!.abrir();
        expect(emitSpy).toHaveBeenCalledOnceWith({ tipo: 'crisoles de almas', operacion: 'detalles' });
    });

    it('abre el listado de un grupo de Detalles y cierra el menú', () => {
        const emitSpy = spyOn(component.ListadoTab, 'emit');
        const trigger = jasmine.createSpyObj('CdkMenuTrigger', ['close']);
        component.triggersOtros = [trigger] as any;

        component.gruposOtros.detalles[0].opciones[0].abrir();

        expect(emitSpy).toHaveBeenCalledOnceWith({ tipo: 'armas', operacion: 'detalles' });
        expect(component.primero.close).toHaveBeenCalled();
        expect(trigger.close).toHaveBeenCalled();
    });

    it('«Mis campañas» abre Social en Campañas y cierra el cajón', () => {
        const nav = jasmine.createSpyObj('UserProfileNavigationService', ['openSocial']);
        const marco = { cerrarMenu: jasmine.createSpy('cerrarMenu') };
        const conCampanas = new BaseMenuComponent(userSvc as any, nav, marco as any);
        for (const panel of ['primero', 'segundo', 'tercero', 'cuarto'] as const)
            conCampanas[panel] = { expanded: false, close: jasmine.createSpy() } as any;

        conCampanas.abrirMisCampanas();

        expect(nav.openSocial).toHaveBeenCalledOnceWith(jasmine.objectContaining({ section: 'campanas' }));
        expect(marco.cerrarMenu).toHaveBeenCalled();
    });

    it('Insertar y Modificar piden el permiso de creación del recurso de cada catálogo y abren su pantalla', () => {
        canCreateRazas = false;
        permissions['monstruos:create'] = true;
        permissions['deidades:create'] = true;
        const emitSpy = spyOn(component.ListadoTab, 'emit');
        const deidades = component.gruposOtros.modificar[2].opciones[2];

        expect(component.puedeGestionar('monstruos')).toBeTrue();
        expect(component.puedeGestionar('tipos de criatura')).toBeFalse();
        expect(deidades.habilitada()).toBeTrue();
        deidades.abrir();
        expect(emitSpy).toHaveBeenCalledOnceWith({ tipo: 'deidades', operacion: 'modificar' });
        emitSpy.calls.reset();

        permissions['clases:create'] = true;
        component.gruposOtros.modificar[1].opciones[0].abrir();
        expect(emitSpy).toHaveBeenCalledOnceWith({ tipo: 'especiales', operacion: 'modificar' });
    });

    it('Insertar y Modificar ofrecen todo el equipo que tiene detalle, con el permiso objetos para lo que no es arma ni armadura (hito 7)', () => {
        const etiquetas = (seccion: 'insertar' | 'modificar' | 'detalles') => component.gruposOtros[seccion][0].opciones.map(opcion => opcion.etiqueta);
        expect(etiquetas('insertar')).toEqual(etiquetas('detalles'));
        expect(etiquetas('modificar')).toEqual(etiquetas('detalles'));
        canCreateRazas = false;
        permissions['objetos:create'] = true;
        const habilitadas = component.gruposOtros.insertar[0].opciones.filter(opcion => opcion.habilitada()).map(opcion => opcion.etiqueta);
        expect(habilitadas).toEqual(['Munición', 'Materiales especiales', 'Aptitudes de armas y armaduras', 'Objetos', 'Conjuntos de objetos']);
        const emitSpy = spyOn(component.ListadoTab, 'emit');
        component.gruposOtros.modificar[0].opciones[5].abrir();
        expect(emitSpy).toHaveBeenCalledOnceWith({ tipo: 'objetos', operacion: 'modificar' });
    });

    it('Criaturas y mundo: tipos de criatura, subtipos, deidades y manuales, en los tres menús (hito 9)', () => {
        const etiquetas = (seccion: 'insertar' | 'modificar' | 'detalles') => component.gruposOtros[seccion][2].opciones.map(opcion => opcion.etiqueta);
        expect(etiquetas('insertar')).toEqual(['Tipos de criatura', 'Subtipos de criatura', 'Deidades', 'Manuales']);
        expect(etiquetas('modificar')).toEqual(etiquetas('insertar'));
        expect(etiquetas('detalles')).toEqual(etiquetas('insertar'));
        canCreateRazas = false;
        permissions['manuales:create'] = true;
        const emitSpy = spyOn(component.ListadoTab, 'emit');
        const manuales = component.gruposOtros.insertar[2].opciones[3];
        expect(manuales.habilitada()).toBeTrue();
        manuales.abrir();
        expect(emitSpy).toHaveBeenCalledOnceWith({ tipo: 'manuales', operacion: 'insertar' });
    });

    it('ninguna opción del menú se queda sin pantalla: con todos los permisos, cada una abre su pestaña (hito 10)', () => {
        userSvc.can.and.returnValue(true);
        const emitSpy = spyOn(component.ListadoTab, 'emit');
        const listado = new ListadoComponent({} as any);
        const principales = CATALOGOS_PRINCIPALES.map((catalogo) => catalogo.lista);
        const otras = (seccion: 'insertar' | 'modificar' | 'detalles') => component.gruposOtros[seccion]
            .flatMap(grupo => grupo.opciones);

        for (const seccion of ['insertar', 'modificar', 'detalles'] as const) {
            expect(otras(seccion).length).withContext(seccion).toBe(seccion === 'detalles' ? 19 : 18);
            for (const opcion of otras(seccion)) {
                emitSpy.calls.reset();
                expect(opcion.habilitada()).withContext(`${seccion}: ${opcion.etiqueta}`).toBeTrue();
                opcion.abrir();
                expect(emitSpy).withContext(`${seccion}: ${opcion.etiqueta}`).toHaveBeenCalledTimes(1);
            }
        }
        // Las líneas de sangre solo se consultan: su alta y su edición son las del racial que son.
        const deDetalles = emitidas(emitSpy, component, 'detalles');
        expect(deDetalles).toContain('líneas de sangre');
        expect(listado.componentes['líneas de sangre']).toBeDefined();
        const otrasListas = deDetalles.filter((lista) => lista !== 'líneas de sangre');
        expect(emitidas(emitSpy, component, 'insertar')).toEqual(otrasListas);
        expect(emitidas(emitSpy, component, 'modificar')).toEqual(otrasListas);
        const listas = [...principales, ...otrasListas];
        for (const lista of listas) {
            expect(tieneInsercion(lista)).withContext(`insertar ${lista}`).toBeTrue();
            expect(tipoEdicionDeListado(lista)).withContext(`modificar ${lista}`).not.toBeNull();
            expect(listado.componentes[lista]).withContext(`detalles ${lista}`).toBeDefined();
        }
        expect(new Set(listas).size).toBe(24);
        // Y al revés: cada pantalla de insertar y de modificar se alcanza desde el menú.
        expect(Object.keys(INSERCIONES_CATALOGO).sort()).toEqual([...listas].sort());
        expect(TIPOS_EDICION.every(tipo => listas.includes(EDICIONES_CATALOGO[tipo].listado))).toBeTrue();
    });

    it('«Ventajas» (ventajas y desventajas) sale con cualquiera de los dos permisos y abre su pantalla', () => {
        canCreateRazas = false;
        const emitSpy = spyOn(component.ListadoTab, 'emit');
        const ventajas = (seccion: 'insertar' | 'modificar') => component.gruposOtros[seccion][1].opciones
            .find((opcion) => opcion.tipo === 'ventaja')!;

        expect(ventajas('insertar').habilitada()).toBeFalse();
        expect(ventajas('modificar').habilitada()).toBeFalse();

        permissions['desventajas:create'] = true;
        expect(ventajas('insertar').habilitada()).toBeTrue();
        expect(ventajas('modificar').habilitada()).toBeTrue();
        expect(component.tieneOpcionesGrupo(component.gruposOtros.insertar[1])).toBeTrue();
        ventajas('insertar').abrir();
        expect(emitSpy).toHaveBeenCalledOnceWith({ tipo: 'ventajas', operacion: 'insertar' });

        permissions['desventajas:create'] = false;
        permissions['ventajas:create'] = true;
        expect(ventajas('modificar').habilitada()).toBeTrue();
    });

    it('marca sin opciones solo el grupo sin permisos', () => {
        canCreateRazas = false;
        permissions['armas:create'] = true;
        const [equipo, rasgos, mundo] = component.gruposOtros.insertar;

        expect(component.tieneOpcionesGrupo(equipo)).toBeTrue();
        expect(component.tieneOpcionesGrupo(rasgos)).toBeFalse();
        expect(component.tieneOpcionesGrupo(mundo)).toBeFalse();
    });

    it('cada opción de los grupos lleva el icono de su catálogo, el mismo en Insertar, Modificar y Detalles', () => {
        const tipos = (seccion: 'insertar' | 'modificar' | 'detalles') =>
            component.gruposOtros[seccion].map(grupo => grupo.opciones.map(opcion => `${opcion.etiqueta}:${opcion.tipo}`));
        expect(component.gruposOtros.detalles.flatMap(g => g.opciones).every(o => !!o.tipo)).toBeTrue();
        expect(tipos('insertar')).toEqual(tipos('modificar'));
        const detalles = tipos('detalles').flat();
        expect(tipos('insertar').flat().every(t => detalles.includes(t))).toBeTrue();
        expect(detalles).toContain('Munición:municion');
        expect(detalles).toContain('Ventajas y desventajas:ventaja');
        expect(detalles).toContain('Subtipos de criatura:subtipo');
        expect(detalles).toContain('Armaduras y escudos:armadura');
    });
});

describe('BaseMenuComponent: los grupos «Otros» y «Mis campañas» en la plantilla', () => {
    let visible$: BehaviorSubject<boolean>;

    beforeEach(async () => {
        visible$ = new BehaviorSubject<boolean>(false);
        await TestBed.configureTestingModule({
            declarations: [BaseMenuComponent],
            imports: [CdkMenuModule],
            providers: [
                {
                    provide: UserService,
                    useValue: {
                        Usuario: { nombre: '', correo: '', permisos: 0 },
                        IsLoggedIn: false,
                        isLoggedIn$: new Subject<boolean>(),
                        can: () => true,
                        getPermissionDeniedMessage: () => 'Sin permisos suficientes.',
                    },
                },
                { provide: UserProfileNavigationService, useValue: jasmine.createSpyObj('UserProfileNavigationService', ['openSocial']) },
                { provide: MisCampanasService, useValue: { visible$ } },
            ],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();
    });

    afterEach(() => document.querySelectorAll('.cdk-overlay-container .menu-otros-panel').forEach((panel) => panel.remove()));

    const panelAbierto = (): string | null =>
        document.querySelector('.cdk-overlay-container .menu-otros-panel')?.getAttribute('aria-label') ?? null;

    it('con un grupo abierto, pasar por encima de otro lo cambia (barra de menús de la CDK)', () => {
        const fixture = TestBed.createComponent(BaseMenuComponent);
        fixture.detectChanges();
        const grupos = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.menu-otros-grupos'))
            .map((barra) => Array.from(barra.querySelectorAll<HTMLButtonElement>('button.menu-otros-trigger')));
        expect(grupos.length).toBe(3);
        const [equipo, rasgos, mundo] = grupos[2];
        expect(grupos[2][0].closest('.menu-otros-grupos')?.getAttribute('role')).toBe('menu');

        rasgos.dispatchEvent(new MouseEvent('mouseenter'));
        fixture.detectChanges();
        expect(panelAbierto()).toBeNull();

        equipo.click();
        fixture.detectChanges();
        expect(panelAbierto()).toBe('Equipo');

        rasgos.dispatchEvent(new MouseEvent('mouseenter'));
        fixture.detectChanges();
        expect(panelAbierto()).toBe('Rasgos y aptitudes');
        expect(document.querySelectorAll('.cdk-overlay-container .menu-otros-panel').length).toBe(1);
        expect(equipo.getAttribute('aria-expanded')).toBe('false');

        mundo.dispatchEvent(new MouseEvent('mouseenter'));
        fixture.detectChanges();
        expect(panelAbierto()).toBe('Criaturas y mundo');

        fixture.componentInstance.cerrarOtros();
        fixture.detectChanges();
        expect(panelAbierto()).toBeNull();
        fixture.destroy();
    });

    it('pinta los seis principales en Insertar, Modificar y Detalles, en singular y con su icono', () => {
        const fixture = TestBed.createComponent(BaseMenuComponent);
        fixture.detectChanges();
        const botones = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button.menu-opcion'));
        const seis = ['Raza', 'Clase', 'Dote', 'Conjuro', 'Monstruo', 'Plantilla'];
        expect(botones.map((boton) => boton.textContent?.trim())).toEqual([...seis, ...seis, ...seis]);
        expect(botones[0].querySelector('app-icono-rol')).not.toBeNull();
        // Insertar y Modificar, dentro de su `span` con el tooltip de los permisos; Detalles, sin él.
        expect(botones.slice(0, 12).every((boton) => boton.parentElement?.tagName === 'SPAN')).toBeTrue();
        expect(botones.slice(12).some((boton) => boton.parentElement?.tagName === 'SPAN')).toBeFalse();
        fixture.destroy();
    });

    it('«Mis campañas» va encima de «Dados» solo cuando toca', () => {
        const fixture = TestBed.createComponent(BaseMenuComponent);
        fixture.detectChanges();
        const elemento = fixture.nativeElement as HTMLElement;
        expect(elemento.querySelector('.menu-campanas')).toBeNull();

        visible$.next(true);
        fixture.detectChanges();
        const campanas = elemento.querySelector('.menu-campanas');
        expect(campanas?.textContent?.trim()).toBe('Mis campañas');
        expect(campanas?.nextElementSibling?.textContent?.trim()).toBe('Dados');
        fixture.destroy();
    });
});
