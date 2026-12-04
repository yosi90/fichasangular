import { NgZone } from '@angular/core';
import { crearDobleYosiftware } from 'src/testing/yosiftware/yosiftware-doble';
import type { ControlDelDoble } from 'src/testing/yosiftware/yosiftware-doble';
import { AppToastService } from './app-toast.service';
import { PlatformSessionService } from './platform-session.service';

/** `iniciar` deja oyentes en `window`: que un cambio de cuenta de otra prueba no recargue la página de Karma. */
class SesionDePrueba extends PlatformSessionService {
    protected override recargarPagina(): void { }
}

describe('AppToastService, por la cola de avisos de la plataforma', () => {
    let anterior: unknown;
    let control: ControlDelDoble;
    let sesion: PlatformSessionService;
    let service: AppToastService;

    /** Lo que ha pedido la web a `yosiftware.avisos.mostrar`, en orden. */
    async function avisos(): Promise<any[]> {
        for (let i = 0; i < 5; i++)
            await Promise.resolve();
        return control.llamadasA('avisos.mostrar').map((argumentos) => argumentos[0]);
    }

    beforeEach(() => {
        anterior = (window as any).yosiftware;
        const doble = crearDobleYosiftware({ cuenta: { id: 'a', alias: 'ana' } });
        control = doble.control;
        (window as any).yosiftware = doble.yosiftware;
        sesion = new SesionDePrueba(new NgZone({ enableLongStackTrace: false }));
        service = new AppToastService(sesion);
    });

    afterEach(() => {
        (window as any).yosiftware = anterior;
    });

    it('cada tipo con el suyo de la plataforma, y la duración de la plataforma si no se da', async () => {
        sesion.iniciar();
        service.showSuccess('Perfil guardado');
        service.showError('No se ha podido guardar.');
        service.showInfo('Hay una invitación nueva.');
        service.showSystem('Yosiftware: Nuevo aviso');

        const mostrados = await avisos();

        expect(mostrados.map((aviso) => aviso.tipo)).toEqual(['exito', 'error', 'info', 'aviso']);
        expect(mostrados.map((aviso) => aviso.texto)).toEqual(['Perfil guardado', 'No se ha podido guardar.', 'Hay una invitación nueva.', 'Yosiftware: Nuevo aviso']);
        expect(mostrados.every((aviso) => !('duracion' in aviso))).toBeTrue();
    });

    it('la duración explícita, la etiqueta dada y la lista sin líneas vacías', async () => {
        sesion.iniciar();
        service.showInfo('Con esa decisión el personaje ha ignorado las restricciones de tu campaña:', {
            durationMs: 10000,
            dedupeKey: 'reglas-ignoradas:Una razón.|Otra.',
            lista: ['Una razón.', ' ', 'Otra.'],
        });

        const [aviso] = await avisos();

        expect(aviso).toEqual({
            texto: 'Con esa decisión el personaje ha ignorado las restricciones de tu campaña:',
            tipo: 'info',
            etiqueta: 'reglas-ignoradas:Una razón.|Otra.',
            duracion: 10000,
            lista: ['Una razón.', 'Otra.'],
        });
    });

    it('la misma etiqueta aunque cambie la cuenta atrás del texto (la plataforma lo suma como «×2»)', async () => {
        sesion.iniciar();
        service.showError('Bloqueado. Inténtalo de nuevo en 30 s.', { dedupeKey: 'guard.uid-1.cooldown' });
        service.showError('Bloqueado. Inténtalo de nuevo en 29 s.', { dedupeKey: 'guard.uid-1.cooldown' });

        const mostrados = await avisos();

        expect(mostrados.map((aviso) => aviso.etiqueta)).toEqual(['guard.uid-1.cooldown', 'guard.uid-1.cooldown']);
        expect(mostrados[1].texto).toBe('Bloqueado. Inténtalo de nuevo en 29 s.');
    });

    it('sin etiqueta dada, el tipo, la categoría y el texto: el mismo aviso repetido lleva la misma', async () => {
        sesion.iniciar();
        service.showSuccess('Solicitud retirada.', { category: 'amistad' });
        service.showSuccess('Solicitud retirada.', { category: 'amistad' });
        service.showSuccess('Solicitud retirada.', { category: 'campanas' });

        const etiquetas = (await avisos()).map((aviso) => aviso.etiqueta);

        expect(etiquetas[0]).toBe(etiquetas[1]);
        expect(etiquetas[2]).not.toBe(etiquetas[0]);
    });

    it('sanea los mensajes técnicos de los errores, y uno vacío lleva la frase de respaldo', async () => {
        sesion.iniciar();
        service.showError('Error de integridad de datos.');
        service.showSuccess('   ');

        const mostrados = await avisos();

        expect(mostrados.map((aviso) => aviso.texto)).toEqual(['No se pudo completar la acción.', 'Acción completada.']);
    });

    it('con el SDK aún sin cargar, el aviso espera y sale en cuanto carga, sin perderse', async () => {
        service.showSuccess('Personaje guardado');
        expect(await avisos()).toEqual([]);

        sesion.iniciar();

        expect((await avisos()).map((aviso) => aviso.texto)).toEqual(['Personaje guardado']);
    });
});
