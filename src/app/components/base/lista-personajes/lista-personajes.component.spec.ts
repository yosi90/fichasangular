import { Subject, of } from 'rxjs';
import { ListaPersonajesComponent } from './lista-personajes.component';
import { Campana } from 'src/app/interfaces/campaña';
import { PersonajeSimple } from 'src/app/interfaces/simplificaciones/personaje-simple';

describe('ListaPersonajesComponent', () => {
    function buildPersonaje(partial: Partial<PersonajeSimple> = {}): PersonajeSimple {
        return {
            Id: 1,
            Nombre: 'Personaje',
            ownerUid: null,
            ownerDisplayName: null,
            campaignId: null,
            campaignName: null,
            accessReason: null,
            visible_otros_usuarios: false,
            Id_region: 0,
            Region: null,
            Raza: { Id: 1, Nombre: 'Humano', Manual: '' } as any,
            RazaBase: null,
            Clases: 'Guerrero 1',
            Personalidad: '',
            Contexto: '',
            Campana: 'Sin campaña',
            Trama: 'Trama base',
            Subtrama: 'Subtrama base',
            Archivado: false,
            ...partial,
        };
    }

    function createComponent(campanas$: Subject<Campana[]>, userOverrides: Record<string, any> = {}) {
        return new ListaPersonajesComponent(
            {
                ceateDataTable: () => [],
                getPersonajes: async () => of([]),
            } as any,
            {
                getListCampanas: async () => campanas$.asObservable(),
            } as any,
            {
                announce: jasmine.createSpy('announce'),
            } as any,
            {
                isLoggedIn$: of(true),
                CurrentUserUid: 'uid-actor',
                ...userOverrides,
            } as any,
        );
    }

    it('cargarCampanas reacciona a emisiones posteriores del listado vivo', async () => {
        const campanas$ = new Subject<Campana[]>();
        const component = createComponent(campanas$);

        await (component as any).cargarCampanas();

        campanas$.next([
            { Id: 0, Nombre: 'Sin campaña', Tramas: [] },
            { Id: 7, Nombre: 'Caballeros', Tramas: [] },
        ]);

        expect(component.Campanas.map((item) => item.Nombre)).toEqual(['Sin campaña', 'Caballeros']);
        expect(component.defaultCampana).toBe('Sin campaña');
    });

    it('ngOnDestroy libera la suscripción de campañas', async () => {
        const campanas$ = new Subject<Campana[]>();
        const component = createComponent(campanas$);

        await (component as any).cargarCampanas();
        campanas$.next([
            { Id: 0, Nombre: 'Sin campaña', Tramas: [] },
            { Id: 7, Nombre: 'Caballeros', Tramas: [] },
        ]);

        component.ngOnDestroy();
        campanas$.next([
            { Id: 0, Nombre: 'Sin campaña', Tramas: [] },
            { Id: 8, Nombre: 'Costa', Tramas: [] },
        ]);

        expect(component.Campanas.map((item) => item.Nombre)).toEqual(['Sin campaña', 'Caballeros']);
    });

    it('la línea del personaje enseña cada clase con su nivel («Burlón 4»)', () => {
        const component = createComponent(new Subject<Campana[]>());

        expect(component.extraerClases('Guerrero 3, Mago(2), Pícaro').map((c) => component.textoClase(c))).toEqual(['Guerrero 3', 'Mago 2', 'Pícaro']);
    });

    it('el buscador de la cabecera filtra por nombre, raza o clase sin tildes y «Limpiar filtros» lo vacía', () => {
        const component = createComponent(new Subject<Campana[]>());
        component.Personajes = [
            buildPersonaje({ Id: 1, Nombre: 'Lázaro' }),
            buildPersonaje({ Id: 2, Nombre: 'Ajira' }),
        ];

        component.buscar('  LAZARO ');
        expect(component.personajesDS.data.map((item) => item.Id)).toEqual([1]);
        expect(component.hayFiltros).toBeTrue();

        component.limpiarFiltros();
        expect(component.textoBusqueda).toBe('');
        expect(component.personajesDS.data.map((item) => item.Id)).toEqual([1, 2]);
    });

    it('filtroPersonajes permite mostrar solo personajes propios', () => {
        const component = createComponent(new Subject<Campana[]>());
        component.Personajes = [
            buildPersonaje({ Id: 1, Nombre: 'Propio con ownerUid', ownerUid: 'uid-actor' }),
            buildPersonaje({ Id: 2, Nombre: 'Propio por accessReason', ownerUid: null, accessReason: 'owner' }),
            buildPersonaje({ Id: 3, Nombre: 'Ajeno', ownerUid: 'uid-otro', accessReason: 'campaign_public' }),
        ];
        component.mostrarSoloMios = true;

        component.filtroPersonajes();

        expect(component.personajesDS.data.map((item) => item.Id)).toEqual([1, 2]);
    });

    it('filtroPersonajes filtra por visibilidad publica o privada', () => {
        const component = createComponent(new Subject<Campana[]>());
        component.Personajes = [
            buildPersonaje({ Id: 1, Nombre: 'Publico', visible_otros_usuarios: true }),
            buildPersonaje({ Id: 2, Nombre: 'Privado', visible_otros_usuarios: false }),
        ];

        component.filtroVisibilidad = 'publicos';
        component.filtroPersonajes();
        expect(component.personajesDS.data.map((item) => item.Id)).toEqual([1]);

        component.filtroVisibilidad = 'privados';
        component.filtroPersonajes();
        expect(component.personajesDS.data.map((item) => item.Id)).toEqual([2]);
    });

    it('AlternarSoloMios no activa el filtro si no hay sesion iniciada', () => {
        const component = createComponent(new Subject<Campana[]>(), {
            isLoggedIn$: of(false),
            CurrentUserUid: '',
        });
        component.sesionIniciada = false;

        component.AlternarSoloMios();

        expect(component.mostrarSoloMios).toBeFalse();
    });

    it('separa jugadores y PNJ con su cuenta, y enseña qué es y su nivel (NEP de un PJ, VD de un PNJ)', () => {
        const component = createComponent(new Subject<Campana[]>());
        component.Personajes = [
            buildPersonaje({ Id: 1, Nombre: 'Brenna', tipo: 'pj', nep: 5 }),
            buildPersonaje({ Id: 2, Nombre: 'Ignivarax', tipo: 'pnj', nep: null, vd: 18 }),
            buildPersonaje({ Id: 3, Nombre: 'Sin tipo' }),
        ];

        component.filtroPersonajes();
        expect(component.filtrosTipo.map((f) => `${f.texto} · ${f.total}`)).toEqual(['Todos · 3', 'Personajes jugadores · 2', 'PNJ · 1']);
        expect(component.columnsToDisplay).toContain('QueEs');
        expect(component.columnsToDisplay).toContain('Nivel');

        component.elegirFiltroTipo('pnj');
        expect(component.personajesDS.data.map((item) => item.Id)).toEqual([2]);
        expect(component.hayFiltros).toBeTrue();
        component.elegirFiltroTipo('pj');
        expect(component.personajesDS.data.map((item) => item.Id)).toEqual([1, 3]);

        const [brenna, ignivarax, sinTipo] = component.Personajes;
        expect([component.textoTipo(brenna), component.textoNivel(brenna)]).toEqual(['Personaje jugador', 'NEP 5']);
        expect([component.textoTipo(ignivarax), component.textoNivel(ignivarax)]).toEqual(['PNJ', 'VD 18']);
        expect(component.textoNivel(sinTipo)).toBe('—');

        component.limpiarFiltros();
        expect(component.filtroTipo).toBe('todos');
    });

    it('escribe la raza con su edad, «Dragón rojo (cría)», como en la ficha y la creación; sin categoría de edad, solo la raza', () => {
        const component = createComponent(new Subject<Campana[]>());
        const cria = buildPersonaje({ Raza: { Id: 4, Nombre: 'Dragón rojo' } as any, categoriaEdad: 'Cría', tipo: 'pnj', vd: 4 });
        const humano = buildPersonaje({ Raza: { Id: 1, Nombre: 'Humano' } as any, categoriaEdad: null });

        expect(component.textoRaza(cria)).toBe('Dragón rojo (cría)');
        expect(component.textoRaza(humano)).toBe('Humano');
    });
});
