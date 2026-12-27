import { CreacionAbiertaService } from './creacion-abierta.service';
import { NuevoPersonajeService } from './nuevo-personaje.service';

describe('CreacionAbiertaService', () => {
    let creacion: CreacionAbiertaService;
    let motor: NuevoPersonajeService;

    beforeEach(() => {
        creacion = new CreacionAbiertaService();
        motor = new NuevoPersonajeService();
    });

    it('sin el creador cargado no hay nada elegido y cerrar no falla', () => {
        expect(creacion.TipoPersonajeCreacion).toBeNull();
        expect(() => creacion.resetearCreacionNuevoPersonaje()).not.toThrow();
    });

    it('guarda el inicio pedido para el motor y se lo da una sola vez', () => {
        creacion.pedirInicioPnjDeRaza({ idRaza: 7, nombre: 'Ogro', dgs: 6 });
        creacion.conectar(motor);
        expect(motor.tomarInicioPedido()).toEqual({ idRaza: 7, nombre: 'Ogro', dgs: 6 });

        // Se vuelve a abrir la pestaña: el inicio de antes ya no cuenta.
        creacion.conectar(motor);
        expect(motor.hayInicioPedido).toBeFalse();
    });

    it('cerrar antes de que llegue el creador olvida el inicio pedido', () => {
        creacion.pedirInicioPnjDeRaza({ idRaza: 7, nombre: 'Ogro' });
        creacion.resetearCreacionNuevoPersonaje();
        creacion.conectar(motor);
        expect(motor.hayInicioPedido).toBeFalse();
    });

    it('con el creador cargado, el motor manda: el inicio le llega al momento, dice qué se crea y se reinicia', () => {
        creacion.conectar(motor);
        const avisos: string[] = [];
        motor.iniciosPedidos$.subscribe(() => avisos.push(motor.tomarInicioPedido()?.nombre ?? ''));
        creacion.pedirInicioPnjDeRaza({ idRaza: 7, nombre: 'Ogro' });
        expect(avisos).toEqual(['Ogro']);

        motor.elegirTipoPersonaje('pnj');
        expect(creacion.TipoPersonajeCreacion).toBe('pnj');
        creacion.resetearCreacionNuevoPersonaje();
        expect(creacion.TipoPersonajeCreacion).toBeNull();
    });
});
