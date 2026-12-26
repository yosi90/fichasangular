import { fakeAsync, flushMicrotasks, tick } from '@angular/core/testing';
import { BehaviorSubject, of, Subject } from 'rxjs';
import Swal from 'sweetalert2';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { UserProfileNavigationService } from 'src/app/services/user-profile-navigation.service';
import { TabControlComponent } from './tab-control.component';

function crearComponente(overrides?: { pSvc?: any; novedadesSvc?: any; userProfileNavSvc?: any; tema?: any; creadorEnCampana?: any; }): TabControlComponent {
    const isLoggedIn$ = new BehaviorSubject<boolean>(false);
    const permisos$ = new BehaviorSubject<number>(0);
    const banStatus$ = new BehaviorSubject<any>({
        restriction: null,
        sanction: null,
        isActiveNow: false,
        endsAtUtc: null,
        expiresInMs: null,
    });
    const userSvc = {
        Usuario: { permisos: 0 },
        isLoggedIn$,
        permisos$,
        banStatus$,
    } as any;
    const ngZone = { run: (fn: () => void) => fn() } as any;
    const monstruoSvc = { getMonstruo: jasmine.createSpy('getMonstruo').and.callFake((id: number) => of({ Id: id, Nombre: `Monstruo ${id}`, Descripcion: 'Detalle' })) } as any;
    const armaSvc = { getArma: jasmine.createSpy('getArma').and.returnValue(of({ Id: 70, Nombre: 'Espada larga' })) } as any;
    const armaduraSvc = { getArmadura: jasmine.createSpy('getArmadura').and.returnValue(of({ Id: 71, Nombre: 'Escudo pesado', Es_escudo: true })) } as any;
    const deidadSvc = {
        getDeidad: jasmine.createSpy('getDeidad').and.returnValue(of({ Id: 72, Nombre: 'Heironeous' })),
        getDeidades: jasmine.createSpy('getDeidades').and.returnValue(of([{ Id: 72, Nombre: 'Heironeous' }])),
    } as any;
    const equipoSvc = {
        getEntrada: jasmine.createSpy('getEntrada').and.callFake((tipo: string, id: number) => of({ tipo, item: { Id: id, Nombre: 'Flechas' } })),
    } as any;
    const incarnumSvc = {
        getFusion: jasmine.createSpy('getFusion').and.callFake((id: number) => of({ Id: id, Nombre: 'Yelmo de cristal' })),
        getChakra: jasmine.createSpy('getChakra').and.callFake((id: number) => of({ Id: id, Nombre: 'Corona' })),
    } as any;
    const pSvc = overrides?.pSvc ?? {} as any;
    const puertaSubida = new SubidaNivelPuertaService();
    const navegacionRolSvc = { aperturas$: new Subject<any>(), anunciarPestanaActiva: jasmine.createSpy('anunciarPestanaActiva') } as any;
    const userProfileNavSvc = overrides?.userProfileNavSvc ?? {
        privateProfileOpen$: new Subject<any>(),
        publicProfileOpen$: new Subject<any>(),
        socialOpen$: new Subject<any>(),
        ayudaOpen$: new Subject<any>(),
        nuevoPersonajeEnCampana$: new Subject<any>(),
    } as any;
    const component = new TabControlComponent(
        userSvc,
        pSvc,
        {} as any,
        {} as any,
        {} as any,
        {} as any,
        {} as any,
        {} as any,
        {} as any,
        {} as any,
        {} as any,
        {} as any,
        {} as any,
        monstruoSvc,
        armaSvc,
        armaduraSvc,
        deidadSvc,
        { resetearCreacionNuevoPersonaje: jasmine.createSpy('resetearCreacionNuevoPersonaje') } as any,
        navegacionRolSvc,
        ngZone,
        userProfileNavSvc,
        equipoSvc,
        incarnumSvc,
        overrides?.novedadesSvc,
        puertaSubida,
        overrides?.tema,
        overrides?.creadorEnCampana,
    );

    const buildTabs = () => {
        const tabs: any[] = [];
        if (component.novedadesTabOpen)
            tabs.push({ textLabel: 'Novedades' });
        if (!component.soloCreador)
            tabs.push({ textLabel: 'Personajes' });
        if (component.usrLoggedIn && component.privateProfileTabOpen)
            tabs.push({ textLabel: 'Mi perfil' });
        if (component.socialTabOpen)
            tabs.push({ textLabel: 'Social' });
        if (component.ayudaTabOpen)
            tabs.push({ textLabel: 'Ayuda' });
        if (component.dadosTabOpen)
            tabs.push({ textLabel: 'Dados' });
        (component.detallesPersonajeAbiertos ?? []).forEach((pj: any) => tabs.push({ textLabel: pj.Nombre }));
        (component.subidasNivelAbiertas ?? []).forEach((subida: any) => tabs.push({ textLabel: `Subir de nivel: ${subida.nombre}` }));
        (component.publicProfileTabs ?? []).forEach((tab: any) => tabs.push({ textLabel: component.getEtiquetaPerfilPublico(tab) }));
        if (component.AbrirNuevoPersonajeTab)
            tabs.push({ textLabel: 'Nuevo personaje' });
        (component.listadoTabsAbiertos ?? []).forEach((tab: any) => tabs.push({ textLabel: component.getEtiquetaListadoTab(tab) }));
        Object.values(component.ediciones ?? {}).forEach((abiertas: any) => abiertas.forEach((tab: any) => tabs.push({ textLabel: component.etiquetaEdicion(tab) })));
        (component.detallesManualAbiertos ?? []).forEach((manual: any) => tabs.push({ textLabel: component.getEtiquetaManual(manual) }));
        (component.detallesRazaAbiertos ?? []).forEach((raza: any) => tabs.push({ textLabel: raza.Nombre }));
        (component.detallesConjuroAbiertos ?? []).forEach((conjuro: any) => tabs.push({ textLabel: conjuro.Nombre }));
        (component.detallesSortilegaAbiertos ?? []).forEach((tupla: any) => tabs.push({ textLabel: tupla.ap.Conjuro.Nombre }));
        (component.detallesTipoCriaturaAbiertos ?? []).forEach((tipo: any) => tabs.push({ textLabel: tipo.Nombre }));
        (component.detallesRasgoAbiertos ?? []).forEach((rasgo: any) => tabs.push({ textLabel: rasgo.Nombre }));
        (component.detallesClaseAbiertos ?? []).forEach((clase: any) => tabs.push({ textLabel: component.getEtiquetaClase(clase) }));
        (component.detallesEspecialAbiertos ?? []).forEach((especial: any) => tabs.push({ textLabel: component.getEtiquetaEspecial(especial) }));
        (component.detallesRacialAbiertos ?? []).forEach((racial: any) => tabs.push({ textLabel: component.getEtiquetaRacial(racial) }));
        (component.detallesDoteAbiertos ?? []).forEach((dote: any) => tabs.push({ textLabel: component.getEtiquetaDote(dote) }));
        (component.detallesVentajaAbiertos ?? []).forEach((ventaja: any) => tabs.push({ textLabel: component.getEtiquetaVentaja(ventaja) }));
        (component.detallesPlantillaAbiertos ?? []).forEach((plantilla: any) => tabs.push({ textLabel: component.getEtiquetaPlantilla(plantilla) }));
        (component.detallesSubtipoAbiertos ?? []).forEach((subtipo: any) => tabs.push({ textLabel: component.getEtiquetaSubtipo(subtipo) }));
        (component.detallesMonstruoAbiertos ?? []).forEach((monstruo: any) => tabs.push({ textLabel: component.getEtiquetaMonstruo(monstruo) }));
        (component.detallesArmaAbiertos ?? []).forEach((arma: any) => tabs.push({ textLabel: component.getEtiquetaArma(arma) }));
        (component.detallesArmaduraAbiertos ?? []).forEach((armadura: any) => tabs.push({ textLabel: component.getEtiquetaArmadura(armadura) }));
        (component.detallesEquipoAbiertos ?? []).forEach((entrada: any) => tabs.push({ textLabel: component.getEtiquetaEquipo(entrada) }));
        (component.detallesDeidadAbiertos ?? []).forEach((deidad: any) => tabs.push({ textLabel: component.getEtiquetaDeidad(deidad) }));
        (component.detallesFusionAbiertos ?? []).forEach((fusion: any) => tabs.push({ textLabel: component.getEtiquetaFusion(fusion) }));
        (component.detallesChakraAbiertos ?? []).forEach((chakra: any) => tabs.push({ textLabel: component.getEtiquetaChakra(chakra) }));
        return tabs;
    };

    (component as any).TabGroup = {
        selectedIndex: 0,
        _tabs: { toArray: () => buildTabs() },
    };
    (component as any).activeTabKey = 'base:personajes';
    (component as any).__monstruoSvc = monstruoSvc;
    (component as any).__equipoSvc = equipoSvc;
    (component as any).__incarnumSvc = incarnumSvc;
    (component as any).__userSvc = userSvc;
    (component as any).__isLoggedIn$ = isLoggedIn$;
    (component as any).__permisos$ = permisos$;
    (component as any).__banStatus$ = banStatus$;
    (component as any).__userProfileNavSvc = userProfileNavSvc;
    (component as any).__navegacionRolSvc = navegacionRolSvc;
    (component as any).__puertaSubida = puertaSubida;

    return component;
}

describe('TabControlComponent navegación por origen', () => {
    const crearClase = (id: number, nombre: string) => ({ Id: id, Nombre: nombre } as any);
    const crearConjuro = (id: number, nombre: string) => ({ Id: id, Nombre: nombre } as any);
    const crearRaza = (id: number, nombre: string) => ({ Id: id, Nombre: nombre } as any);
    const crearMonstruo = (id: number, nombre: string) => ({ Id: id, Nombre: nombre } as any);

    it('«Crear PNJ con clases» de un monstruo pide «Nuevo personaje» con su raza (fase 5, tanda 3b)', () => {
        const component = crearComponente();
        const pedido = jasmine.createSpy('NuevoPersonajeSolicitado');
        component.NuevoPersonajeSolicitado.subscribe(pedido);

        component.crearPnjDeMonstruo({ monstruo: { Id: 4299, Nombre: 'Saga marina', Raza: { Id: 500, Nombre: 'Saga marina', Solo_pnj: true } } as any, dgs: null });
        expect(pedido).toHaveBeenCalledOnceWith({ idRaza: 500, nombre: 'Saga marina' });

        component.crearPnjDeMonstruo({ monstruo: { Id: 1, Nombre: 'Sin raza' } as any, dgs: null });
        expect(pedido).toHaveBeenCalledTimes(1);
    });

    it('con los DG elegidos en «Avance», «Nuevo personaje» los trae ya elegidos (fase 5, tanda 5b)', () => {
        const component = crearComponente();
        const pedido = jasmine.createSpy('NuevoPersonajeSolicitado');
        component.NuevoPersonajeSolicitado.subscribe(pedido);

        component.crearPnjDeMonstruo({ monstruo: { Id: 4152, Nombre: 'Gárgola', Raza: { Id: 417, Nombre: 'Gárgola', Solo_pnj: true } } as any, dgs: 12 });
        expect(pedido).toHaveBeenCalledOnceWith({ idRaza: 417, nombre: 'Gárgola', dgs: 12 });
    });

    it('una población se abre en su pestaña una sola vez, con el nombre que diga la población, y se cierra', async () => {
        const component = crearComponente();
        const apertura = { clase: 'poblacion' as const, idCampana: 7, idPoblacion: 3, nombre: 'Puerto Alto', campana: 'La mina inundada' };
        await component.abrirPoblacion(apertura);
        await component.abrirPoblacion(apertura);
        expect(component.poblacionesAbiertas.length).toBe(1);
        const [abierta] = component.poblacionesAbiertas;
        expect(abierta.entradas).toEqual(jasmine.objectContaining({ idCampana: 7, idPoblacion: 3, campana: 'La mina inundada' }));
        (abierta.entradas['alNombrar'] as (nombre: string) => void)('Puerto Viejo');
        expect(abierta.nombre).toBe('Puerto Viejo');

        component.quitarPoblacion(3);
        expect(component.poblacionesAbiertas).toEqual([]);
    });

    it('cierra pestaña activa y vuelve a su origen inmediato', fakeAsync(() => {
        const component = crearComponente();
        const clase = crearClase(11, 'Guerrero');
        const conjuro = crearConjuro(77, 'Bola de fuego');

        component.abrirDetallesClase(clase);
        tick(120);
        component.abrirDetallesConjuro(conjuro);
        tick(120);

        component.quitarDetallesConjuro(conjuro);

        expect((component as any).activeTabKey).toBe('clase:11');
        expect(component.detallesConjuroAbiertos.length).toBe(0);
    }));

    it('usa fallback a personajes si el origen ya no existe', fakeAsync(() => {
        const component = crearComponente();
        const clase = crearClase(12, 'Mago');
        const conjuro = crearConjuro(78, 'Misil mágico');

        component.abrirDetallesClase(clase);
        tick(120);
        component.abrirDetallesConjuro(conjuro);
        tick(120);

        component.quitarDetallesClase(clase);
        expect((component as any).activeTabKey).toBe('conjuro:78');

        component.quitarDetallesConjuro(conjuro);
        expect((component as any).activeTabKey).toBe('base:personajes');
    }));

    it('no relinka origen al reabrir una pestaña ya abierta', fakeAsync(() => {
        const component = crearComponente();
        const clase = crearClase(13, 'Clérigo');

        component.abrirDetallesClase(clase);
        tick(120);

        component.AbrirNuevoPersonajeTab = 1;
        (component as any).selectTabByKey('base:nuevo');
        component.abrirDetallesClase(clase);

        component.quitarDetallesClase(clase);

        expect((component as any).activeTabKey).toBe('base:personajes');
    }));

    it('cerrar pestaña en segundo plano mantiene la pestaña activa actual', fakeAsync(() => {
        const component = crearComponente();
        const raza = crearRaza(4, 'Elfo');
        const conjuro = crearConjuro(80, 'Escudo');

        component.abrirDetallesRaza(raza);
        tick(120);
        component.abrirDetallesConjuro(conjuro);
        tick(120);

        component.quitarDetallesRaza(raza);

        expect((component as any).activeTabKey).toBe('conjuro:80');
    }));

    it('ESC aplica la misma política de retorno por origen', fakeAsync(() => {
        const component = crearComponente();
        const clase = crearClase(14, 'Druida');
        const conjuro = crearConjuro(81, 'Convocar aliado');

        component.abrirDetallesClase(clase);
        tick(120);
        component.abrirDetallesConjuro(conjuro);
        tick(120);

        component.onEscPressed();

        expect((component as any).activeTabKey).toBe('clase:14');
        expect(component.detallesConjuroAbiertos.length).toBe(0);
    }));

    it('abre detalle de monstruo desde listado dinámico, con su detalle leído por el id de la entrada del índice', fakeAsync(() => {
        const component = crearComponente();
        const monstruoSvc = (component as any).__monstruoSvc;
        monstruoSvc.getMonstruo.calls.reset();
        const entradaDelIndice = { Id: 21, Nombre: 'Hidra', Manual: { Id: 1, Nombre: 'Manual de monstruos', Pagina: 155 } } as any;

        component.abrirListadoTab('monstruos', 'detalles');
        tick(120);
        component.recibirObjetoListado({ item: entradaDelIndice, tipo: 'monstruos' });
        tick(120);

        expect(monstruoSvc.getMonstruo).toHaveBeenCalledOnceWith(21);
        expect(component.detallesMonstruoAbiertos.length).toBe(1);
        expect(component.detallesMonstruoAbiertos[0]).not.toBe(entradaDelIndice);
        expect((component.detallesMonstruoAbiertos[0] as any).Descripcion).toBe('Detalle');
        expect((component as any).activeTabKey).toBe('monstruo:21');
    }));

    it('la búsqueda global abre un monstruo por el id de su entrada del índice', fakeAsync(() => {
        const component = crearComponente();
        const spy = spyOn(component, 'abrirDetallesMonstruoPorId');

        component.abrirDesdeNavegacion({ clase: 'detalle', lista: 'monstruos', item: { Id: 44, Nombre: 'Mantícora' } });

        expect(spy).toHaveBeenCalledOnceWith(44);
    }));

    it('abre detalle de arma desde listado dinámico', fakeAsync(() => {
        const component = crearComponente();
        const arma = { Id: 31, Nombre: 'Espada larga' } as any;

        component.abrirListadoTab('armas', 'detalles');
        tick(120);
        component.recibirObjetoListado({ item: arma, tipo: 'armas' });
        tick(120);

        expect(component.detallesArmaAbiertos.length).toBe(1);
        expect((component as any).activeTabKey).toBe('arma:31');
    }));

    it('en modificar raciales la fila abre una tab de edición y no el detalle', fakeAsync(() => {
        const component = crearComponente();
        const racial = {
            Id: 41,
            Nombre: 'Alas',
        } as any;

        component.abrirListadoTab('raciales', 'modificar');
        tick(120);
        component.recibirObjetoListado({ item: racial, tipo: 'raciales' }, 'modificar');
        tick(120);

        expect(component.ediciones.racial).toEqual([{
            key: 'edicion:racial:41',
            tipo: 'racial',
            id: 41,
            nombre: 'Alas',
        }]);
        expect(component.detallesRacialAbiertos.length).toBe(0);
        expect((component as any).activeTabKey).toBe('edicion:racial:41');
    }));

    it('abrir detalles desde listado de raciales sigue abriendo el detalle', fakeAsync(() => {
        const component = crearComponente();
        const racial = {
            Id: 42,
            Nombre: 'Visión en la penumbra',
            Descripcion: '',
            Dotes: [],
            Habilidades: { Base: [], Custom: [] },
            Caracteristicas: [],
            Salvaciones: [],
            Sortilegas: [],
            Ataques: [],
            Prerrequisitos_flags: { raza: false, caracteristica_minima: false },
            Prerrequisitos: { raza: [], caracteristica: [] },
        } as any;

        component.abrirListadoTab('raciales', 'modificar');
        tick(120);
        component.recibirObjetoListado({ item: racial, tipo: 'raciales' }, 'detalles');
        tick(120);

        expect(component.detallesRacialAbiertos.length).toBe(1);
        expect(component.ediciones.racial.length).toBe(0);
        expect((component as any).activeTabKey).toBe('racial:42');
    }));

    it('avisa antes de cerrar una edición de racial con cambios pendientes', async () => {
        const component = crearComponente();
        component.ediciones.racial = [{
            key: 'edicion:racial:41',
            tipo: 'racial',
            id: 41,
            nombre: 'Alas',
        }];
        (component as any).editoresDeCatalogo = {
            toArray: () => [{
                editorTabKey: 'edicion:racial:41',
                confirmarSalidaSiHayCambios: jasmine.createSpy('confirmarSalidaSiHayCambios').and.resolveTo(false),
            }],
        };

        const cerrado = await component.quitarEdicion('edicion:racial:41');

        expect(cerrado).toBeFalse();
        expect(component.ediciones.racial.length).toBe(1);
    });

    it('actualizar un racial sustituye su detalle abierto y renombra la tab de edición', () => {
        const component = crearComponente();
        component.detallesRacialAbiertos = [{
            Id: 41,
            Nombre: 'Alas',
        } as any];
        component.ediciones.racial = [{
            key: 'edicion:racial:41',
            tipo: 'racial',
            id: 41,
            nombre: 'Alas',
        }];

        component.onEdicionGuardada('racial', {
            Id: 41,
            Nombre: 'Alas perfeccionadas',
            Descripcion: 'Nueva descripción',
            Oficial: true,
            Dotes: [],
            Habilidades: { Base: [], Custom: [] },
            Caracteristicas: [],
            Salvaciones: [],
            Sortilegas: [],
            Ataques: [],
            Prerrequisitos_flags: { raza: false, caracteristica_minima: false },
            Prerrequisitos: { raza: [], caracteristica: [] },
        });

        expect(component.detallesRacialAbiertos[0].Nombre).toBe('Alas perfeccionadas');
        expect(component.ediciones.racial[0].nombre).toBe('Alas perfeccionadas');
    });

    it('cada catálogo con «Modificar» abre su pestaña desde su listado, una sola vez, y la refresca al guardar', fakeAsync(() => {
        const component = crearComponente();
        component.detallesIdiomaAbiertos = [{ Id: 7, Nombre: 'Dracónico', Descripcion: '', Secreto: false, Oficial: true } as any];

        component.recibirObjetoListado({ item: { Id: 7, Nombre: 'Dracónico' }, tipo: 'idiomas' }, 'modificar');
        tick(120);
        component.recibirObjetoListado({ item: { Id: 7, Nombre: 'Dracónico' }, tipo: 'idiomas' }, 'modificar');
        tick(120);
        component.recibirObjetoListado({ item: { Id: 3, Nombre: 'Vampiro' }, tipo: 'plantillas' }, 'modificar');
        tick(120);

        expect(component.ediciones.idioma.map((tab) => tab.key)).toEqual(['edicion:idioma:7']);
        expect(component.ediciones.plantilla.map((tab) => tab.key)).toEqual(['edicion:plantilla:3']);
        expect(component.etiquetaEdicion(component.ediciones.plantilla[0])).toBe('Modificar: Vampiro');
        expect(component.textoEdicion(component.ediciones.idioma[0])).toBe('Editar Dracónico');

        component.onEdicionGuardada('idioma', { Id: 7, Nombre: 'Dracónico antiguo' });
        expect(component.ediciones.idioma[0].nombre).toBe('Dracónico antiguo');
        expect(component.detallesIdiomaAbiertos[0].Nombre).toBe('Dracónico antiguo');
    }));

    it('un tipo de criatura del menú de modificar abre su pestaña de «Modificar» y, al guardarlo, refresca su detalle (hito 9)', fakeAsync(() => {
        const component = crearComponente();
        component.detallesTipoCriaturaAbiertos = [{ Id: 11, Nombre: 'Humanoide' } as any];

        component.recibirObjetoListado({ item: { Id: 11, Nombre: 'Humanoide' } as any, tipo: 'tipos de criatura' }, 'modificar');
        tick(120);

        expect(component.ediciones.tipo_criatura).toEqual([{ key: 'edicion:tipo_criatura:11', tipo: 'tipo_criatura', id: 11, nombre: 'Humanoide' }]);
        component.onEdicionGuardada('tipo_criatura', { Id: 11, Nombre: 'Humanoide (MM)' } as any);
        expect(component.detallesTipoCriaturaAbiertos[0].Nombre).toBe('Humanoide (MM)');
    }));

    it('un manual: el listado abre su detalle o su «Modificar», y guardar cambia sus datos sin perder lo que lo cita (hito 9)', fakeAsync(() => {
        const component = crearComponente();
        const manual = { Id: 47, Nombre: 'Manual de monstruos', Incluye_tipos: false, Asociados: { Tipos: [{ Id: 1, Nombre: 'Aberración' }] } } as any;

        component.recibirObjetoListado({ item: manual, tipo: 'manuales' }, 'detalles');
        component.recibirObjetoListado({ item: manual, tipo: 'manuales' }, 'modificar');
        tick(120);

        expect(component.detallesManualAbiertos.length).toBe(1);
        expect(component.ediciones.manual.map((tab) => tab.key)).toEqual(['edicion:manual:47']);
        component.onEdicionGuardada('manual', { Id: 47, Nombre: 'Manual de monstruos', Incluye_tipos: true } as any);
        expect(component.detallesManualAbiertos[0].Incluye_tipos).toBeTrue();
        expect(component.detallesManualAbiertos[0].Asociados.Tipos.length).toBe(1);
    }));

    it('una raza del menú de modificar abre su pestaña de «Modificar» y, al guardarla, refresca su detalle', fakeAsync(() => {
        const component = crearComponente();
        component.detallesRazaAbiertos = [{ Id: 5, Nombre: 'Orco' } as any];

        component.recibirObjetoListado({ item: { Id: 5, Nombre: 'Orco' } as any, tipo: 'razas' }, 'modificar');
        tick(120);

        expect(component.ediciones.raza).toEqual([{ key: 'edicion:raza:5', tipo: 'raza', id: 5, nombre: 'Orco' }]);
        component.onEdicionGuardada('raza', { Id: 5, Nombre: 'Orco gris' } as any);
        expect(component.detallesRazaAbiertos[0].Nombre).toBe('Orco gris');
        expect(component.ediciones.raza[0].nombre).toBe('Orco gris');
    }));

    it('cerrar edición de racial sin cambios quita la tab cuando el editor lo emite', async () => {
        const component = crearComponente();
        component.ediciones.racial = [{
            key: 'edicion:racial:41',
            tipo: 'racial',
            id: 41,
            nombre: 'Alas',
        }];
        (component as any).editoresDeCatalogo = {
            toArray: () => [{
                editorTabKey: 'edicion:racial:41',
                confirmarSalidaSiHayCambios: jasmine.createSpy('confirmarSalidaSiHayCambios').and.resolveTo(true),
            }],
        };

        const cerrado = await component.quitarEdicion('edicion:racial:41');

        expect(cerrado).toBeTrue();
        expect(component.ediciones.racial.length).toBe(0);
    });

    it('abre el detalle de un objeto desde su listado y lo cierra volviendo al listado', fakeAsync(() => {
        const component = crearComponente();
        const objeto = { Id: 40, Nombre: 'Capa de resistencia +1' } as any;

        component.abrirListadoTab('objetos', 'detalles');
        tick(120);
        component.recibirObjetoListado({ item: { tipo: 'objeto', item: objeto }, tipo: 'objetos' });
        tick(120);

        expect(component.detallesEquipoAbiertos.length).toBe(1);
        expect((component as any).activeTabKey).toBe('equipo:objeto:40');
        expect(component.getEtiquetaEquipo(component.detallesEquipoAbiertos[0])).toBe('Capa de resistencia +1 (Objeto)');

        component.recibirObjetoListado({ item: { tipo: 'objeto', item: objeto }, tipo: 'objetos' });
        expect(component.detallesEquipoAbiertos.length).toBe(1);

        component.quitarDetallesEquipo(component.detallesEquipoAbiertos[0]);
        tick(120);
        expect(component.detallesEquipoAbiertos.length).toBe(0);
        expect((component as any).activeTabKey).toBe('listado:detalles:objetos');
    }));

    it('abre la munición por id con su tipo', () => {
        const component = crearComponente();

        component.abrirDetallesEquipoPorId({ tipo: 'municion', id: 1 });

        expect((component as any).__equipoSvc.getEntrada).toHaveBeenCalledWith('municion', 1);
        expect(component.detallesEquipoAbiertos.map((e) => e.tipo)).toEqual(['municion']);
    });

    it('abre detalle de armadura por id', () => {
        const component = crearComponente();

        component.abrirDetallesArmaduraPorId(71);

        expect(component.detallesArmaduraAbiertos.length).toBe(1);
    });

    it('abre fusiones y chakras por id una sola vez y los cierra por su etiqueta', fakeAsync(() => {
        const component = crearComponente();

        component.abrirDetallesFusionPorId(12);
        component.abrirDetallesFusionPorId(12);
        component.abrirDetallesChakraPorId(34);
        tick(120);

        expect((component as any).__incarnumSvc.getFusion).toHaveBeenCalledTimes(1);
        expect(component.detallesFusionAbiertos.map((f) => f.Id)).toEqual([12]);
        expect(component.detallesChakraAbiertos.map((c) => c.Id)).toEqual([34]);
        expect((component as any).activeTabKey).toBe('chakra:34');

        expect(component.quitarDetallesFusion('Yelmo de cristal (Crisol de almas)')).toBeTrue();
        tick(120);
        expect(component.detallesFusionAbiertos.length).toBe(0);
        expect(component.quitarDetallesChakra(component.detallesChakraAbiertos[0])).toBeTrue();
        tick(120);
        expect(component.detallesChakraAbiertos.length).toBe(0);
    }));

    it('abre detalle de deidad por id', () => {
        const component = crearComponente();

        component.abrirDetallesDeidadPorId(72);

        expect(component.detallesDeidadAbiertos.length).toBe(1);
    });

    it('abre detalle de deidad por nombre', () => {
        const component = crearComponente();

        component.abrirDetallesDeidadPorNombre('Heironeous');

        expect(component.detallesDeidadAbiertos.length).toBe(1);
    });

    it('navegación desde manual enruta tipo monstruo por id', () => {
        const component = crearComponente();
        const spy = spyOn(component, 'abrirDetallesMonstruoPorId');

        (component as any).abrirDesdeManual({ tipo: 'monstruo', id: 44, nombre: 'Mantícora', manualId: 2 });

        expect(spy).toHaveBeenCalledWith(44);
    });

    it('ESC cierra monstruo y vuelve al origen', fakeAsync(() => {
        const component = crearComponente();
        const raza = crearRaza(4, 'Elfo');
        const monstruo = crearMonstruo(66, 'Lobo terrible');

        component.abrirDetallesRaza(raza);
        tick(120);
        component.abrirDetallesMonstruo(monstruo);
        tick(120);

        component.onEscPressed();

        expect(component.detallesMonstruoAbiertos.length).toBe(0);
        expect((component as any).activeTabKey).toBe('raza:4');
    }));

    it('onNuevoPersonajeFinalizado cierra nuevo personaje y abre detalles', () => {
        const component = crearComponente();
        const cerrarSpy = spyOn(component, 'quitarNuevoPersonaje');
        const abrirSpy = spyOn(component, 'abrirDetallesPersonaje').and.resolveTo();

        component.onNuevoPersonajeFinalizado(123);

        expect(cerrarSpy).toHaveBeenCalled();
        expect(abrirSpy).toHaveBeenCalledWith(123);
    });

    it('abrirDetallesPersonaje no duplica pestañas ante nuevas emisiones del mismo observable', fakeAsync(() => {
        const subject = new Subject<any>();
        const pSvc = {
            getDetallesPersonaje: jasmine.createSpy('getDetallesPersonaje').and.resolveTo(subject.asObservable()),
        };
        const component = crearComponente({ pSvc });

        void component.abrirDetallesPersonaje(42);
        tick();

        subject.next({ Id: 42, Nombre: 'Druida' } as any);
        tick(120);
        expect(component.detallesPersonajeAbiertos.length).toBe(1);

        subject.next({ Id: 42, Nombre: 'Druida actualizado' } as any);
        tick(120);
        expect(component.detallesPersonajeAbiertos.length).toBe(1);
    }));

    it('«Subir a nivel N» de la ficha abre la subida de ese personaje en su pestaña, una sola vez (sesiones, fase 4)', fakeAsync(() => {
        const component = crearComponente();
        component.componentesDeSesion.subida = class { } as any;
        const abrir = spyOn(component, 'abrirSubidaNivel').and.callThrough();
        component.ngOnInit();
        component.detallesPersonajeAbiertos = [{ Id: 42, Nombre: 'Tordek' } as any];

        (component as any).__puertaSubida.solicitar(42);
        tick(120);
        (component as any).__puertaSubida.solicitar(42);
        tick(120);

        expect(abrir).toHaveBeenCalledWith(42, 'subida');
        expect(component.subidasNivelAbiertas.map((s) => [s.idPersonaje, s.nombre])).toEqual([[42, 'Tordek']]);
        expect((component as any).activeTabKey).toBe('subida:42');

        component.subidasNivelAbiertas[0].cerrar();
        tick(120);
        expect(component.subidasNivelAbiertas.length).toBe(0);
        component.ngOnDestroy();
    }));

    it('«Adquirir una plantilla» del historial abre su pestaña, aparte de la subida del mismo personaje (sesiones, fase 7)', fakeAsync(() => {
        const component = crearComponente();
        component.componentesDeSesion.subida = class { } as any;
        component.componentesDeSesion.plantilla = class { } as any;
        component.ngOnInit();
        component.detallesPersonajeAbiertos = [{ Id: 42, Nombre: 'Tordek' } as any];

        (component as any).__puertaSubida.solicitar(42);
        tick(120);
        (component as any).__puertaSubida.solicitar(42, 'plantilla');
        tick(120);

        expect(component.subidasNivelAbiertas.map((s) => [s.idPersonaje, s.modo])).toEqual([[42, 'subida'], [42, 'plantilla']]);
        expect((component as any).activeTabKey).toBe('plantilla:42');
        expect(component.PESTANAS_DE_SESION.plantilla.titulo).toBe('Adquirir una plantilla');
        component.ngOnDestroy();
    }));

    it('«Elegir dominios» de la ficha abre «Corregir la ficha» con su destino y, ya abierta, se lo vuelve a dar (tanda 8p, B1)', fakeAsync(() => {
        const component = crearComponente();
        component.componentesDeSesion.correccion = class { } as any;
        component.ngOnInit();
        component.detallesPersonajeAbiertos = [{ Id: 42, Nombre: 'Tordek' } as any];

        (component as any).__puertaSubida.solicitar(42, 'correccion', 'dominiosRaciales');
        tick(120);
        expect(component.subidasNivelAbiertas.map((s) => [s.idPersonaje, s.modo])).toEqual([[42, 'correccion']]);
        expect(component.subidasNivelAbiertas[0].entradas['destino']).toEqual({ donde: 'dominiosRaciales', vez: 1 });
        expect((component as any).activeTabKey).toBe('correccion:42');

        (component as any).__puertaSubida.solicitar(42, 'correccion', 'dominiosRaciales');
        tick(120);
        expect(component.subidasNivelAbiertas.length).toBe(1);
        expect(component.subidasNivelAbiertas[0].entradas['destino']).toEqual({ donde: 'dominiosRaciales', vez: 2 });
        component.ngOnDestroy();
    }));

    it('mantiene pestañas separadas para listado e insercion', fakeAsync(() => {
        const component = crearComponente();

        component.abrirListadoTab('dotes', 'detalles');
        tick(120);
        component.abrirListadoTab('conjuros', 'insertar');
        tick(120);

        expect(component.listadoTabsAbiertos.map((tab) => tab.key)).toEqual([
            'listado:detalles:dotes',
            'listado:insertar:conjuros',
        ]);
        expect((component as any).activeTabKey).toBe('listado:insertar:conjuros');
    }));

    it('ESC cierra la pestaña de listado activa y vuelve al origen', fakeAsync(() => {
        const component = crearComponente();
        const clase = crearClase(15, 'Explorador');

        component.abrirDetallesClase(clase);
        tick(120);
        component.abrirListadoTab('dotes', 'detalles');
        tick(120);

        component.onEscPressed();
        flushMicrotasks();

        expect(component.listadoTabsAbiertos.length).toBe(0);
        expect((component as any).activeTabKey).toBe('clase:15');
    }));

    it('avisa antes de cerrar insertar razas si hay raciales pendientes', async () => {
        const component = crearComponente();
        component.abrirListadoTab('razas', 'insertar');
        const insercion = {
            tipo: 'raza',
            modo: 'crear',
            confirmarSalidaConRacialesPendientes: jasmine.createSpy('confirmarSalidaConRacialesPendientes').and.resolveTo(false),
        };
        const modificacion = {
            tipo: 'raza',
            modo: 'editar',
            confirmarSalidaConRacialesPendientes: jasmine.createSpy('confirmarSalidaConRacialesPendientes').and.resolveTo(true),
        };
        const otraInsercion = {
            tipo: 'clase',
            modo: 'crear',
            confirmarSalidaConRacialesPendientes: jasmine.createSpy('confirmarSalidaConRacialesPendientes').and.resolveTo(true),
        };
        // La de «Modificar» y la de otro catálogo pueden ir antes en las pestañas: pregunta la de «Nueva raza».
        (component as any).formulariosDeCatalogo = { find: (fn: (c: any) => boolean) => [modificacion, otraInsercion, insercion].find(fn) };

        const cerrado = await component.quitarListado('listado:insertar:razas');

        expect(cerrado).toBeFalse();
        expect(insercion.confirmarSalidaConRacialesPendientes).toHaveBeenCalled();
        expect(component.listadoTabsAbiertos.length).toBe(1);
    });

    it('abre mi perfil como tab dinamica y la puede cerrar con ESC', fakeAsync(() => {
        const component = crearComponente();
        component.usrLoggedIn = true;

        component.abrirPerfilPrivado();
        tick(120);

        expect(component.privateProfileTabOpen).toBeTrue();
        expect((component as any).activeTabKey).toBe('base:perfil');

        component.onEscPressed();

        expect(component.privateProfileTabOpen).toBeFalse();
        expect((component as any).activeTabKey).toBe('base:personajes');
    }));

    it('abre social como tab dinámica y la puede cerrar con ESC', fakeAsync(() => {
        const component = crearComponente();

        component.abrirSocial({ section: 'amistades', requestId: 4 });
        tick(120);

        expect(component.socialTabOpen).toBeTrue();
        expect(component.socialOpenRequest?.section).toBe('amistades');
        expect((component as any).activeTabKey).toBe('base:social');

        component.onEscPressed();

        expect(component.socialTabOpen).toBeFalse();
        expect((component as any).activeTabKey).toBe('base:personajes');
    }));

    it('la Ayuda es una sola pestaña: se abre en su sección, cambia de sección sin abrir otra y se cierra con ESC', fakeAsync(() => {
        const component = crearComponente();

        component.abrirAyuda({ seccion: 'primeros-pasos', id: 1 });
        tick(120);
        expect(component.ayudaTabOpen).toBeTrue();
        expect(component.ayudaSolicitud?.seccion).toBe('primeros-pasos');
        expect((component as any).activeTabKey).toBe('base:ayuda');

        component.abrirAyuda({ seccion: 'legal', id: 2 });
        tick(120);
        expect(component.ayudaSolicitud?.seccion).toBe('legal');
        expect((component as any).buildOrderedTabKeys().filter((k: string) => k === 'base:ayuda').length).toBe(1);

        component.onEscPressed();
        expect(component.ayudaTabOpen).toBeFalse();
        expect((component as any).activeTabKey).toBe('base:personajes');
    }));

    it('los Dados son una sola pestaña: el menú la abre por el bus, si ya está abierta va a ella y se cierra con ESC', fakeAsync(() => {
        const component = crearComponente();
        component.ngOnInit();
        const navegacion = (component as any).__navegacionRolSvc;

        navegacion.aperturas$.next({ clase: 'dados' });
        tick(120);
        expect(component.dadosTabOpen).toBeTrue();
        expect((component as any).activeTabKey).toBe('base:dados');

        component.abrirAyuda();
        tick(120);
        navegacion.aperturas$.next({ clase: 'dados' });
        tick(120);
        expect((component as any).activeTabKey).toBe('base:dados');
        expect((component as any).buildOrderedTabKeys().filter((k: string) => k === 'base:dados').length).toBe(1);

        component.onEscPressed();
        expect(component.dadosTabOpen).toBeFalse();
        component.ngOnDestroy();
    }));

    describe('Novedades', () => {
        const conPreferencia = (abrir: boolean) => ({ abrirAlEntrar: jasmine.createSpy('abrirAlEntrar').and.resolveTo(abrir) });

        it('al entrar se abre antes de Personajes y queda elegida', fakeAsync(() => {
            const component = crearComponente({ novedadesSvc: conPreferencia(true) });
            component.ngOnInit();
            flushMicrotasks();
            tick(120);

            expect(component.novedadesTabOpen).toBeTrue();
            expect((component as any).buildOrderedTabKeys().slice(0, 2)).toEqual(['base:novedades', 'base:personajes']);
            expect((component as any).activeTabKey).toBe('base:novedades');
            expect((component as any).TabGroup.selectedIndex).toBe(0);
            component.ngOnDestroy();
        }));

        it('con «Abrir Novedades al entrar» apagada no se abre sola, pero se abre a mano (una sola) y se cierra con ESC', fakeAsync(() => {
            const component = crearComponente({ novedadesSvc: conPreferencia(false) });
            component.ngOnInit();
            flushMicrotasks();
            tick(120);
            expect(component.novedadesTabOpen).toBeFalse();
            expect((component as any).activeTabKey).toBe('base:personajes');

            (component as any).__navegacionRolSvc.aperturas$.next({ clase: 'novedades' });
            tick(120);
            (component as any).__navegacionRolSvc.aperturas$.next({ clase: 'novedades' });
            tick(120);
            expect((component as any).buildOrderedTabKeys().filter((k: string) => k === 'base:novedades').length).toBe(1);
            expect((component as any).activeTabKey).toBe('base:novedades');

            component.onEscPressed();
            expect(component.novedadesTabOpen).toBeFalse();
            expect((component as any).activeTabKey).toBe('base:personajes');
            component.ngOnDestroy();
        }));

        it('si mientras se decidía ya se fue a otra pestaña, la abre sin quitarle el sitio', fakeAsync(() => {
            let decidir!: (abrir: boolean) => void;
            const component = crearComponente({ novedadesSvc: { abrirAlEntrar: () => new Promise<boolean>((r) => decidir = r) } });
            component.ngOnInit();
            component.abrirDados();
            tick(120);
            decidir(true);
            flushMicrotasks();
            tick(120);

            expect(component.novedadesTabOpen).toBeTrue();
            expect((component as any).activeTabKey).toBe('base:dados');
            component.ngOnDestroy();
        }));

        it('ESC en Personajes no cierra nada aunque Novedades esté delante', fakeAsync(() => {
            const component = crearComponente({ novedadesSvc: conPreferencia(true) });
            component.ngOnInit();
            flushMicrotasks();
            tick(120);
            (component as any).selectTabByKey('base:personajes');

            component.onEscPressed();

            expect(component.novedadesTabOpen).toBeTrue();
            expect((component as any).activeTabKey).toBe('base:personajes');
            component.ngOnDestroy();
        }));

        it('el Esc con el que se cierra un menú no cierra también la pestaña', fakeAsync(() => {
            const component = crearComponente({ novedadesSvc: conPreferencia(true) });
            component.ngOnInit();
            flushMicrotasks();
            tick(120);
            const usado = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
            usado.preventDefault();

            component.handleKeyboardEvent(usado);
            expect(component.novedadesTabOpen).toBeTrue();

            // Tampoco el que cierra una ventana de encima (las tiendas de una sesión).
            const capa = document.body.appendChild(document.createElement('div'));
            capa.setAttribute('aria-modal', 'true');
            component.handleKeyboardEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
            capa.remove();
            expect(component.novedadesTabOpen).toBeTrue();

            component.handleKeyboardEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
            expect(component.novedadesTabOpen).toBeFalse();
            component.ngOnDestroy();
        }));

        it('al cerrar sesión sigue abierta y elegida: es pública', fakeAsync(() => {
            const component = crearComponente({ novedadesSvc: conPreferencia(true) });
            component.ngOnInit();
            flushMicrotasks();
            tick(120);
            (component as any).__isLoggedIn$.next(true);
            (component as any).__isLoggedIn$.next(false);

            expect(component.novedadesTabOpen).toBeTrue();
            expect((component as any).activeTabKey).toBe('base:novedades');
            component.ngOnDestroy();
        }));
    });

    it('al cerrar sesión se cierra la pestaña de los Dados', fakeAsync(() => {
        const component = crearComponente();
        component.ngOnInit();
        (component as any).__isLoggedIn$.next(true);
        component.abrirDados();
        tick(120);
        (component as any).__isLoggedIn$.next(false);
        expect(component.dadosTabOpen).toBeFalse();
        component.ngOnDestroy();
    }));

    describe('crear un personaje en una campaña que ya viene elegida', () => {
        const creadorFalso = () => jasmine.createSpyObj('CreadorEnCampanaService', ['abrir', 'abrirIncrustado', 'cerrar', 'terminar']);
        let direccionOriginal: string;

        beforeEach(() => direccionOriginal = window.location.href);
        afterEach(() => window.history.replaceState(window.history.state, '', direccionOriginal));

        it('el enlace normal, sin sesión, abre «Nuevo personaje» con la campaña de la dirección y la limpia', fakeAsync(() => {
            window.history.replaceState(window.history.state, '', `${window.location.pathname}?vista=nuevo-personaje&campana=7`);
            const creadorEnCampana = creadorFalso();
            const component = crearComponente({ userProfileNavSvc: new UserProfileNavigationService({} as any), creadorEnCampana });
            const abierto = jasmine.createSpy('abierto');
            component.NuevoPersonajeAbierto.subscribe(abierto);
            component.ngOnInit();
            tick(120);
            expect(creadorEnCampana.abrir).toHaveBeenCalledOnceWith(7);
            expect(abierto).toHaveBeenCalledTimes(1);
            expect(window.location.search).toBe('');
            component.ngOnDestroy();
        }));

        it('con otro personaje empezado no lo pisa; al cerrar la pestaña se olvida la campaña', fakeAsync(() => {
            const navegacion = new UserProfileNavigationService({} as any);
            const creadorEnCampana = creadorFalso();
            const component = crearComponente({ userProfileNavSvc: navegacion, creadorEnCampana });
            component.ngOnInit();
            component.AbrirNuevoPersonajeTab = 1;
            navegacion.abrirVista(new URLSearchParams('vista=nuevo-personaje&campana=7'));
            tick(120);
            expect(creadorEnCampana.abrir).not.toHaveBeenCalled();
            component.quitarNuevoPersonaje();
            tick(120);
            expect(creadorEnCampana.cerrar).toHaveBeenCalledTimes(1);
            component.ngOnDestroy();
        }));

        it('dentro de otra web, solo el creador: sin Personajes ni Novedades, y al terminar no abre la ficha', fakeAsync(() => {
            const creadorEnCampana = creadorFalso();
            const component = crearComponente({ creadorEnCampana });
            component.soloCreador = true;
            component.ngOnInit();
            tick(120);
            expect(creadorEnCampana.abrirIncrustado).toHaveBeenCalledTimes(1);
            expect((component as any).buildOrderedTabKeys()).toEqual(['base:nuevo']);
            expect(component.hayDetallesDelCreador).toBeFalse();
            const abrirFicha = spyOn(component, 'abrirDetallesPersonaje').and.resolveTo();
            component.onNuevoPersonajeFinalizado(50);
            expect(creadorEnCampana.terminar).toHaveBeenCalledTimes(1);
            expect(abrirFicha).not.toHaveBeenCalled();
            expect(component.AbrirNuevoPersonajeTab).toBe(1);
            component.ngOnDestroy();
        }));
    });

    describe('la Ayuda de un enlace (?vista=ayuda, la privacidad de 3.5 Companion)', () => {
        let direccionOriginal: string;
        const irA = (direccion: string) => window.history.replaceState(window.history.state, '', `${window.location.pathname}${direccion}`);

        beforeEach(() => direccionOriginal = window.location.href);
        afterEach(() => window.history.replaceState(window.history.state, '', direccionOriginal));

        it('se abre al cargar, sin sesión, en Legal y su apartado, y limpia la dirección', fakeAsync(() => {
            irA('?vista=ayuda&seccion=legal#legal-companion');
            const component = crearComponente({ userProfileNavSvc: new UserProfileNavigationService({} as any) });
            component.ngOnInit();

            expect(component.ayudaTabOpen).toBeTrue();
            expect(component.ayudaSolicitud?.seccion).toBe('legal');
            expect(component.ayudaSolicitud?.apartado).toBe('legal-companion');
            expect(window.location.search).toBe('');
            expect(window.location.hash).toBe('');

            // Sin cuenta llega otro `false` (el de Firebase): no es cerrar sesión y la Ayuda sigue abierta.
            (component as any).__isLoggedIn$.next(false);
            tick(120);
            expect(component.ayudaTabOpen).toBeTrue();
            expect((component as any).activeTabKey).toBe('base:ayuda');
            component.ngOnDestroy();
        }));

        it('una sección desconocida abre Primeros pasos, sin apartado', fakeAsync(() => {
            irA('?vista=ayuda&seccion=otra');
            const component = crearComponente({ userProfileNavSvc: new UserProfileNavigationService({} as any) });
            component.ngOnInit();
            tick(120);

            expect(component.ayudaSolicitud?.seccion).toBe('primeros-pasos');
            expect(component.ayudaSolicitud?.apartado).toBeNull();
            component.ngOnDestroy();
        }));

        it('las vistas con cuenta siguen esperando a la sesión', fakeAsync(() => {
            irA('?vista=cuenta');
            const navegacion = new UserProfileNavigationService({} as any);
            const abrirPerfil = spyOn(navegacion, 'openPrivateProfile');
            const component = crearComponente({ userProfileNavSvc: navegacion });
            component.ngOnInit();
            expect(abrirPerfil).not.toHaveBeenCalled();
            expect(component.ayudaTabOpen).toBeFalse();

            (component as any).__isLoggedIn$.next(true);
            expect(abrirPerfil).toHaveBeenCalledWith('resumen');
            tick(120);
            component.ngOnDestroy();
        }));
    });

    it('cerrar la Ayuda vuelve al origen', fakeAsync(() => {
        const component = crearComponente();
        const clase = crearClase(17, 'Paladín');

        component.abrirDetallesClase(clase);
        tick(120);
        component.abrirAyuda();
        tick(120);

        component.quitarAyuda();

        expect(component.ayudaTabOpen).toBeFalse();
        expect((component as any).activeTabKey).toBe('clase:17');
    }));

    it('las pestañas de inserción dicen «Nueva …» y las de edición «Editar …»', () => {
        const component = crearComponente();
        expect(component.getEtiquetaListadoTab({ key: 'listado:razas:insertar', tipo: 'razas', operacion: 'insertar' } as any)).toBe('Nueva raza');
        expect(component.getEtiquetaListadoTab({ key: 'listado:conjuros:insertar', tipo: 'conjuros', operacion: 'insertar' } as any)).toBe('Nuevo conjuro');
        expect(component.getEtiquetaListadoTab({ key: 'listado:razas:detalles', tipo: 'razas', operacion: 'detalles' } as any)).toBe('Lista de razas');
        expect(component.getEtiquetaListadoTab({ key: 'listado:armaduras:detalles', tipo: 'armaduras', operacion: 'detalles' } as any)).toBe('Lista de armaduras y escudos');
        expect(component.etiquetaEdicion({ key: 'r', tipo: 'racial', id: 1, nombre: 'Visión en la oscuridad' })).toBe('Editar racial: Visión en la oscuridad');
    });

    it('la pestaña de una dote enseña su nombre con la elección; el tooltip, también de dónde viene', () => {
        const component = crearComponente();
        const dote = { Dote: { Id: 3, Nombre: 'Soltura con un arma' }, Contexto: { Entidad: 'personaje', Id_extra: 4, Extra: 'Espada larga' } } as any;
        expect(component.getNombreDoteTab(dote)).toBe('Soltura con un arma: Espada larga');
        expect(component.getEtiquetaDote(dote)).toBe('Soltura con un arma (Dote - personaje: Espada larga)');
    });

    it('cada pestaña lleva el icono de su catálogo y variante', () => {
        const component = crearComponente();
        expect(component.tipoRolDeListado('crisoles de almas')).toBe('fusion');
        expect(component.tipoRolDeClase({ Prestigio: true } as any)).toBe('clase-prestigio');
        expect(component.tipoRolDeVentaja({ Coste: 1 } as any)).toBe('desventaja');
        expect(component.tipoRolDeEquipo('conjunto')).toBe('conjunto');
    });

    it('lo que abre la búsqueda global va como si viniera de su listado', () => {
        const component = crearComponente();
        const recibir = spyOn(component, 'recibirObjetoListado');
        const personaje = spyOn(component, 'abrirDetallesPersonaje').and.resolveTo();
        const listado = spyOn(component, 'abrirListadoTab');
        const raza = { Id: 3, Nombre: 'Azurín' };

        component.abrirDesdeNavegacion({ clase: 'detalle', lista: 'razas', item: raza });
        component.abrirDesdeNavegacion({ clase: 'personaje', id: 9 });
        component.abrirDesdeNavegacion({ clase: 'listado', lista: 'dotes' });
        component.abrirDesdeNavegacion({ clase: 'listado', lista: 'dotes', texto: 'azur' });

        expect(recibir).toHaveBeenCalledWith({ item: raza, tipo: 'razas' }, 'detalles');
        expect(personaje).toHaveBeenCalledWith(9);
        expect(listado).toHaveBeenCalledWith('dotes', 'detalles', undefined);
        expect(listado).toHaveBeenCalledWith('dotes', 'detalles', 'azur');
    });

    it('los manuales abren su detalle y sus entradas por el mismo bus', () => {
        const component = crearComponente();
        const manual = spyOn(component, 'abrirDetallesManual');
        const dote = spyOn(component, 'abrirDetallesDotePorId');
        const libro = { Id: 7, Nombre: 'Manual del jugador' } as any;

        component.abrirDesdeNavegacion({ clase: 'manual', manual: libro });
        component.abrirDesdeNavegacion({ clase: 'referencia-manual', referencia: { tipo: 'dote', id: 4, nombre: 'Soltura', manualId: 7 } });

        expect(manual).toHaveBeenCalledWith(libro);
        expect(dote).toHaveBeenCalledWith(4);
    });

    it('«Ver los N» pone el texto en el listado nuevo o en el que ya estaba abierto', () => {
        const component = crearComponente();
        (component as any).focusOpenedTab = () => undefined;
        (component as any).selectTabByKey = () => undefined;

        component.abrirListadoTab('dotes', 'detalles', 'azur');
        expect(component.listadoTabsAbiertos[0].texto).toBe('azur');

        component.abrirListadoTab('dotes', 'detalles', 'toque');
        expect(component.listadoTabsAbiertos.length).toBe(1);
        expect(component.listadoTabsAbiertos[0].texto).toBe('toque');
    });

    it('el menú por catálogo (B) va a Personajes y «Nueva …» de un listado abre su inserción', () => {
        const component = crearComponente();
        const seleccionar = spyOn(component as any, 'selectTabByKey');
        const listado = spyOn(component, 'abrirListadoTab');

        component.abrirDesdeNavegacion({ clase: 'personajes' });
        component.abrirDesdeNavegacion({ clase: 'insercion', lista: 'munición' });

        expect(seleccionar).toHaveBeenCalledWith('base:personajes');
        expect(listado).toHaveBeenCalledOnceWith('munición', 'insertar');
    });

    it('anuncia la pestaña que se ve, para que el menú por catálogo marque su entrada', () => {
        const component = crearComponente();
        const anunciar = (component as any).__navegacionRolSvc.anunciarPestanaActiva as jasmine.Spy;
        anunciar.calls.reset();

        component.onTabChange({ index: 0 });

        expect(anunciar).toHaveBeenCalledWith('base:personajes');
    });

    it('«Modificar» en el detalle de especiales, raciales e idiomas: solo con el menú por catálogo y con permiso', () => {
        const menuLateral$ = new BehaviorSubject<'accion' | 'catalogo'>('accion');
        const component = crearComponente({ tema: { menuLateral$ } });
        const usuario = (component as any).__userSvc;
        usuario.can = jasmine.createSpy('can').and.returnValue(true);
        component.ngOnInit();

        expect(component.modificableSoloEnElDetalle('raciales')).toBeFalse();
        menuLateral$.next('catalogo');
        expect(component.modificableSoloEnElDetalle('especiales')).toBeTrue();
        expect(usuario.can).toHaveBeenCalledWith('clases', 'create');
        usuario.can.and.returnValue(false);
        expect(component.modificableSoloEnElDetalle('especiales')).toBeFalse();
        usuario.can.and.returnValue(true);
        menuLateral$.next('accion');
        expect(component.modificableSoloEnElDetalle('idiomas')).toBeFalse();
        component.ngOnDestroy();
    });

    it('sin el servicio del tema, el menú de siempre: «Modificar» no sale en esos detalles', () => {
        const component = crearComponente();
        (component as any).__userSvc.can = () => true;
        expect(component.modificableSoloEnElDetalle('idiomas')).toBeFalse();
    });
});
