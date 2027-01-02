import { leerHistorial, leerRespuestaSesion } from 'src/app/services/sesiones.service';
import { SolicitudDeSesion, SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { respuestaSesiones } from 'src/testing/sesiones-api';
import { barraExperiencia, cambiosSesion, eventosPrincipales, fechaSesion, pxConPenalizacion, tituloSesion } from './sesiones-texto';

describe('sesiones-texto', () => {
    it('la barra de PX: lo que lleva del nivel actual al siguiente', () => {
        const barra = barraExperiencia({ px: 2640, nivel: 3, pxNivelActual: 3000 - 1000, pxSiguienteNivel: 3000, puedeSubir: false, nivelesPorSubir: 0, sesionAbierta: null });
        expect(barra.texto).toBe('2.640 / 3.000 PX');
        expect(barra.niveles).toBe('nivel 3 → 4');
        expect(barra.porcentaje).toBe(64);
        expect(barra.puedeSubir).toBeFalse();
        expect(barra.varios).toBe('');
    });

    it('con PX para subir: llena, «Subir a nivel N» y cuántos niveles si son varios (respuesta real)', () => {
        const venta = leerRespuestaSesion(respuestaSesiones('venta'));
        const barra = barraExperiencia(venta.experiencia!);
        expect(barra.texto).toBe('1.000 / 1.000 PX');
        expect(barra.porcentaje).toBe(100);
        expect(barra.boton).toBe('Subir a nivel 2');
        expect(barraExperiencia({ ...venta.experiencia!, px: 6100, nivelesPorSubir: 2 }).varios).toBe('(2 niveles)');
        // Con un nivel de dragón pendiente, el botón es ese (contrato: «El avance de edad»).
        expect(barraExperiencia(venta.experiencia!, true).boton).toBe('Nivel de dragón');
    });

    it('de lo de cada escena, solo lo que está entero en el relato y lo que se deshace; lo demás, siempre', () => {
        const evento = (id: number, tipo: string, texto: string, deshacible = false): any => ({ id, tipo, texto, deshacible });
        const eventos = [evento(1, 'estado', 'PG 38 → 21'), evento(2, 'nota', 'nota'), evento(3, 'estado', 'murió'), evento(4, 'estado', 'murió (la cripta)'),
            evento(5, 'descanso', 'descansó una noche'), evento(6, 'estado', 'vuelve a la vida'), evento(7, 'estado', 'PG 5 → 4', true)];
        const ids = (relato: string): number[] => eventosPrincipales({ eventos, relato }).map(({ id }) => id);
        expect(ids('Sesión 3 · nota · murió (la cripta) · vuelve a la vida.')).toEqual([2, 4, 6, 7]);
        expect(ids('Sesión 3.')).toEqual([2, 7]);
    });

    it('la penalización por multiclase, como la API: el neto hacia abajo', () => {
        expect(pxConPenalizacion(5000, 20)).toBe(4000);
        expect(pxConPenalizacion(1199, 20)).toBe(959);
        expect(pxConPenalizacion(1200, 0)).toBe(1200);
    });

    it('la fecha (la de juego o la de abrirla), el título y lo que cambió, de su resumen', () => {
        const [cero, primera, segunda] = leerHistorial(respuestaSesiones('historial_con_abierta')).sesiones;
        expect(fechaSesion(primera)).toBe('12 nov 2026');
        expect(fechaSesion({ fechaJuego: null, abiertaUtc: null })).toBe('');
        expect(tituloSesion(primera)).toBe('Sesión 1 · El camino de Zorvintal');
        expect(tituloSesion(segunda)).toBe('Sesión 2');
        expect(tituloSesion(cero)).toBe('Sesión 0 · Creación');
        expect(cambiosSesion(primera.resumen)).toBe('+1.000 PX · +47 po · NEP 1 → 2');
        expect(cambiosSesion(segunda.resumen)).toBe('');
        expect(cambiosSesion({ pxInicio: 100, pxFin: 0, poInicio: 10, poFin: 5.5, nepInicio: 1, nepFin: 1 })).toBe('−100 PX · −4,5 po');
    });
});

describe('SubidaNivelPuertaService', () => {
    it('lleva el id del personaje y la vía de quien la pide a quien la abre (la subida por defecto), y el aviso de vuelta', () => {
        const puerta = new SubidaNivelPuertaService();
        const pedidas: SolicitudDeSesion[] = [];
        const hechas: number[] = [];
        puerta.solicitudes$.subscribe((s) => pedidas.push(s));
        puerta.subidasHechas$.subscribe((id) => hechas.push(id));

        puerta.solicitar(129);
        puerta.solicitar(0);
        puerta.solicitar(129, 'perdida');
        puerta.subidaHecha(129);

        expect(pedidas).toEqual([{ idPersonaje: 129, modo: 'subida' }, { idPersonaje: 129, modo: 'perdida' }]);
        expect(hechas).toEqual([129]);
    });
});
