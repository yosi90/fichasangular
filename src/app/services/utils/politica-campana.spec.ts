import {
    campanaDejaMantenerDoteSinPrerrequisitos, campanaDejaSaltarAlineamiento, campanaDejaSaltarRequisitosPlantilla, campanasQueDirige,
    leerPoliticaCompra, modoHomebrewDeCampana, ofreceHomebrewALaFicha,
} from './politica-campana';
import { politicaTienda } from './tienda-equipo';

describe('politica-campana', () => {
    it('campanasQueDirige: solo las de su papel de máster, también sin lista', () => {
        const campana = (Id: number, CampaignRole: 'master' | 'jugador' | null) => ({ Id, Nombre: `C${Id}`, CampaignRole, Tramas: [] });
        expect(campanasQueDirige([campana(1, 'jugador'), campana(2, 'master'), campana(3, null)]).map((c) => c.Id)).toEqual([2]);
        expect(campanasQueDirige(null)).toEqual([]);
        expect(campanasQueDirige(undefined)).toEqual([]);
    });

    describe('modoHomebrewDeCampana (la regla de la creación y de la tienda de una sesión)', () => {
        // La regla del contrato (campanas.md, «Los tres modos de homebrew»), la misma que aplica la API.
        it('sin política (sin campaña o un PNJ) o con homebrew general sin límite, todo', () => {
            expect(modoHomebrewDeCampana(null)).toBe('unrestricted');
            expect(modoHomebrewDeCampana(undefined)).toBe('unrestricted');
            expect(modoHomebrewDeCampana({ permitirHomebrewGeneral: true, maxFuentesHomebrewGeneralesPorPersonaje: null })).toBe('unrestricted');
        });

        it('con homebrew general y un límite, hasta ese número de fuentes; con 0, nada', () => {
            expect(modoHomebrewDeCampana({ permitirHomebrewGeneral: true, maxFuentesHomebrewGeneralesPorPersonaje: 2 })).toBe('limited');
            expect(modoHomebrewDeCampana({ permitirHomebrewGeneral: true, maxFuentesHomebrewGeneralesPorPersonaje: 0 })).toBe('forbidden');
        });

        it('sin homebrew general, nada, traiga lo que traiga el límite', () => {
            expect(modoHomebrewDeCampana({ permitirHomebrewGeneral: false, maxFuentesHomebrewGeneralesPorPersonaje: 0 })).toBe('forbidden');
            expect(modoHomebrewDeCampana({ permitirHomebrewGeneral: false, maxFuentesHomebrewGeneralesPorPersonaje: null })).toBe('forbidden');
            expect(modoHomebrewDeCampana({ permitirHomebrewGeneral: false, maxFuentesHomebrewGeneralesPorPersonaje: 2 })).toBe('forbidden');
        });
    });

    it('campanaDejaSaltarRequisitosPlantilla: solo sin campaña o con homebrew sin límite (creación y adquisición)', () => {
        expect(campanaDejaSaltarRequisitosPlantilla(null)).toBeTrue();
        expect(campanaDejaSaltarRequisitosPlantilla({ permitirHomebrewGeneral: true, maxFuentesHomebrewGeneralesPorPersonaje: null })).toBeTrue();
        expect(campanaDejaSaltarRequisitosPlantilla({ permitirHomebrewGeneral: true, maxFuentesHomebrewGeneralesPorPersonaje: 2 })).toBeFalse();
        expect(campanaDejaSaltarRequisitosPlantilla({ permitirHomebrewGeneral: false, maxFuentesHomebrewGeneralesPorPersonaje: null })).toBeFalse();
    });

    describe('leerPoliticaCompra (`politicaCompra` de GET /personajes/{id})', () => {
        it('sin campaña, null', () => {
            expect(leerPoliticaCompra(null)).toBeNull();
            expect(leerPoliticaCompra(undefined)).toBeNull();
            expect(leerPoliticaCompra('no')).toBeNull();
        });

        it('lee sus campos y la tienda la entiende como la política de la creación', () => {
            const politica = leerPoliticaCompra({
                permitirHomebrewGeneral: false, maxFuentesHomebrewGeneralesPorPersonaje: 0, permitirObjetosMagicos: false,
                permitirObjetosAMedida: true, precioMaximoPorObjeto: 500, permitirCopiarConjuros: false, nepMaximoPersonajeNuevo: 3,
                permitirIgnorarRestriccionesAlineamiento: true, permitirReciclaje: false, permitirNivelesEpicos: false,
                permitirTiendaGeneral: false, manualesAdmitidos: [54, 47], manualesQueUsa: [39],
            });
            expect(politica).toEqual({
                permitirHomebrewGeneral: false, maxFuentesHomebrewGeneralesPorPersonaje: 0, permitirObjetosMagicos: false,
                permitirObjetosAMedida: true, precioMaximoPorObjeto: 500, permitirCopiarConjuros: false,
                permitirIgnorarRestriccionesAlineamiento: true, permitirReciclaje: false, permitirNivelesSustitucion: true,
                permitirNivelesEpicos: false, permitirTiendaGeneral: false, manualesAdmitidos: [54, 47], manualesQueUsa: [39],
                permitirCambioDeEspecie: false,
            });
            expect(politicaTienda(politica)).toEqual({ objetosMagicos: false, aMedida: true, precioMaximo: 500, copiarConjuros: false });
            expect(modoHomebrewDeCampana(politica)).toBe('forbidden');
        });

        it('lo que falta, como la política permisiva', () => {
            expect(leerPoliticaCompra({})).toEqual({
                permitirHomebrewGeneral: true, maxFuentesHomebrewGeneralesPorPersonaje: null, permitirObjetosMagicos: true,
                permitirObjetosAMedida: true, precioMaximoPorObjeto: null, permitirCopiarConjuros: true,
                permitirIgnorarRestriccionesAlineamiento: false, permitirReciclaje: true, permitirNivelesSustitucion: true,
                permitirNivelesEpicos: true, permitirTiendaGeneral: true, manualesAdmitidos: null, manualesQueUsa: null,
                // Apagada mientras la campaña no la encienda, también con una API que no la manda.
                permitirCambioDeEspecie: false,
            });
            expect(leerPoliticaCompra({ permitirCambioDeEspecie: true })?.permitirCambioDeEspecie).toBeTrue();
        });
    });

    describe('lo que deja saltarse la corrección de la ficha (las reglas de la API)', () => {
        it('una dote sin sus prerrequisitos, si la campaña admite homebrew; sin campaña, siempre', () => {
            expect(campanaDejaMantenerDoteSinPrerrequisitos(null)).toBeTrue();
            expect(campanaDejaMantenerDoteSinPrerrequisitos({ permitirHomebrewGeneral: true })).toBeTrue();
            expect(campanaDejaMantenerDoteSinPrerrequisitos({ permitirHomebrewGeneral: false })).toBeFalse();
            expect(campanaDejaMantenerDoteSinPrerrequisitos({ permitirHomebrewGeneral: true, maxFuentesHomebrewGeneralesPorPersonaje: 0 })).toBeFalse();
            expect(campanaDejaMantenerDoteSinPrerrequisitos({ permitirHomebrewGeneral: true, maxFuentesHomebrewGeneralesPorPersonaje: 2 })).toBeTrue();
            expect(campanaDejaMantenerDoteSinPrerrequisitos({})).toBeTrue();
        });

        it('una regla de alineamiento, solo con permitirIgnorarRestriccionesAlineamiento; sin campaña, siempre', () => {
            expect(campanaDejaSaltarAlineamiento(null)).toBeTrue();
            expect(campanaDejaSaltarAlineamiento({ permitirIgnorarRestriccionesAlineamiento: true })).toBeTrue();
            expect(campanaDejaSaltarAlineamiento({ permitirIgnorarRestriccionesAlineamiento: false })).toBeFalse();
            expect(campanaDejaSaltarAlineamiento({})).toBeFalse();
        });
    });

    it('ofreceHomebrewALaFicha: solo a una ficha ya homebrew y si la campaña lo admite (sin campaña, sí)', () => {
        expect(ofreceHomebrewALaFicha(false, null)).toBeTrue();
        expect(ofreceHomebrewALaFicha(false, { permitirHomebrewGeneral: true, maxFuentesHomebrewGeneralesPorPersonaje: 2 })).toBeTrue();
        expect(ofreceHomebrewALaFicha(false, { permitirHomebrewGeneral: false })).toBeFalse();
        expect(ofreceHomebrewALaFicha(true, null)).toBeFalse();
        expect(ofreceHomebrewALaFicha(undefined, null)).toBeFalse();
    });
});
