import { ProfileApiError } from 'src/app/interfaces/user-account';
import { crearComoEstaApi, SesionesDeMentira } from 'src/testing/como-esta';
import { CuadernoComoEsta } from './cuaderno-como-esta';
import { leerComoEsta } from './utils/como-esta';

describe('CuadernoComoEsta', () => {
    let sesiones: SesionesDeMentira;
    let cambios: jasmine.Spy;
    const cuaderno = (abierta: number | null = 3): CuadernoComoEsta => {
        sesiones.abierta = abierta;
        return new CuadernoComoEsta(sesiones, 1, leerComoEsta(sesiones.como)!, abierta === null ? null : { numero: abierta }, cambios);
    };

    beforeEach(() => {
        sesiones = new SesionesDeMentira(crearComoEstaApi({ pg: 12 }));
        cambios = jasmine.createSpy('cambios');
    });

    it('apunta lo que le pasa y lo último se deshace', async () => {
        const c = cuaderno();
        expect(await c.apuntar(() => ({ cambio: { dano: 8 } }), ' el trol ')).toBe('hecho');
        expect(sesiones.apuntados[0]).toEqual(jasmine.objectContaining({ tipo: 'estado', comoEsta: { cambio: { dano: 8 } }, concepto: 'el trol', escena: jasmine.any(String) }));
        expect(c.como.pg).toBe(4);
        expect(c.ultimo).toEqual({ texto: 'PG → 4', deshacible: true });
        expect(cambios).toHaveBeenCalledWith(jasmine.anything(), false);
        await c.deshacer();
        expect(c.como.pg).toBe(12);
        expect(c.ultimo).toBeNull();
    });

    it('sin sesión abierta, dice cuál se abre y el primer apunte la abre', async () => {
        const c = cuaderno(null);
        await c.prepararSesion();
        expect(c.avisoDeSesion).toBe('No tiene ninguna sesión abierta: se abre la 4.');
        expect(await c.apuntar(() => ({ cambio: { dano: 1 } }))).toBe('hecho');
        expect(c.numeroDeSesion).toBe(4);
        expect(c.avisoDeSesion).toBe('');
        expect(cambios).toHaveBeenCalledWith(jasmine.anything(), true);
    });

    it('la sesión de la creación no cuenta: se dice cuál se abre, y el primer toque ya apunta', async () => {
        sesiones.ultima = 0;
        const c = cuaderno(0);
        const historial = spyOn(sesiones, 'historial').and.callThrough();
        expect(c.haySesion).toBeFalse();
        // La ficha lo prepara al saber que apunta, y otra vez si se vuelve a leer: se lee una.
        await Promise.all([c.prepararSesion(), c.prepararSesion()]);
        c.poner(c.como, 0);
        await c.prepararSesion();
        expect(historial).toHaveBeenCalledTimes(1);
        expect(c.avisoDeSesion).toBe('No tiene ninguna sesión abierta: se abre la 1.');
        expect(await c.apuntar(() => ({ cambio: { dano: 1 } }))).toBe('hecho');
        expect(c.numeroDeSesion).toBe(1);
    });

    it('un toque antes de saber cuál se abre la abre igual', async () => {
        const c = cuaderno(null);
        void c.prepararSesion();
        expect(await c.apuntar(() => ({ cambio: { dano: 1 } }))).toBe('hecho');
        expect(c.numeroDeSesion).toBe(4);
    });

    it('si la ficha creía que había una y ya no, avisa antes de abrir otra', async () => {
        const c = cuaderno();
        sesiones.abierta = null;
        expect(await c.apuntar(() => ({ cambio: { dano: 1 } }))).toBe('ha_cambiado');
        expect(c.aviso).toContain('se abre la 4');
        expect(sesiones.apuntados).toEqual([]);
    });

    it('dos toques seguidos van de uno en uno, con la versión al día', async () => {
        const c = cuaderno();
        const resultados = await Promise.all([c.apuntar(() => ({ cambio: { dano: 1 } })), c.apuntar(() => ({ cambio: { dano: 2 } }))]);
        expect(resultados).toEqual(['hecho', 'hecho']);
        expect(c.como.pg).toBe(9);
    });

    it('si otro apuntó y cambió lo mismo, no se aplica: lo dice y se vuelve a confirmar', async () => {
        const c = cuaderno();
        await c.apuntar(() => ({ cambio: { dano: 1 } }));
        sesiones.otro({ pg: 15 });
        expect(await c.apuntar(() => ({ cambio: { dano: 8 } }))).toBe('ha_cambiado');
        expect(c.como.pg).toBe(15);
        expect(c.aviso).toBe('Ha cambiado mientras tanto: ahora tiene 15.');
        expect(await c.apuntar(() => ({ cambio: { dano: 8 } }))).toBe('hecho');
        expect(c.como.pg).toBe(7);
    });

    it('si otro apuntó otra cosa, se apunta con la versión nueva', async () => {
        const c = cuaderno();
        await c.apuntar(() => ({ cambio: { dano: 1 } }));
        sesiones.otro({ otros: [{ nombre: 'Le debe un favor', quedanSegundos: null }] });
        expect(await c.apuntar(() => ({ cambio: { dano: 1 } }))).toBe('hecho');
        expect(c.como.pg).toBe(10);
        expect(c.como.otros.length).toBe(1);
    });

    it('si no llega la respuesta, se reintenta con la misma escena; lo que la API no deja, con su frase', async () => {
        const c = cuaderno();
        sesiones.fallos = [new ProfileApiError('', '', 0)];
        const escenas: unknown[] = [];
        const apuntar = sesiones.apuntar.bind(sesiones);
        spyOn(sesiones, 'apuntar').and.callFake((id, s, evento) => { escenas.push((evento as { escena: string; }).escena); return apuntar(id, s, evento); });
        expect(await c.apuntar(() => ({ cambio: { dano: 8 } }))).toBe('error');
        expect(c.error).toBe('No se ha podido apuntar. Sigue en 12.');
        expect(await c.reintentar()).toBe('hecho');
        expect(c.como.pg).toBe(4);
        expect(escenas[0]).toBe(escenas[1]);

        sesiones.fallos = [new ProfileApiError('Está muerto: curarlo no lo devuelve a la vida.', 'no_se_cura', 409)];
        expect(await c.apuntar(() => ({ cambio: { cura: 8 } }))).toBe('error');
        expect(c.error).toBe('Está muerto: curarlo no lo devuelve a la vida.');
        expect(c.reintentable).toBeNull();
    });

    it('con piezas gastadas pide volver a leer la ficha, y dice lo que no se ha gastado', async () => {
        const c = cuaderno();
        sesiones.respuesta = { noGastados: [{ idPersonajeEquipo: 2, nombre: 'Poción', cantidad: 1, motivo: 'ya_no_esta' }] };
        await c.apuntar(() => ({ objetos: [{ idPersonajeEquipo: 2, nombre: 'Poción', cantidad: 1 }] }));
        expect(cambios).toHaveBeenCalledWith(jasmine.anything(), true);
        expect(c.noGastados[0].motivo).toBe('ya_no_esta');
    });
});
