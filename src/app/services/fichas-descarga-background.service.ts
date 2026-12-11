import { Injectable, InjectionToken, Injector, inject } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { FichasDescargaJobView, FichasDescargaOpciones } from '../interfaces/fichas-descarga-background';
import { CompaneroMonstruoDetalle, FamiliarMonstruoDetalle } from '../interfaces/monstruo';
import { Personaje } from '../interfaces/personaje';
import type { FichaPersonajeService } from './ficha-personaje.service';
import { toArray } from 'src/app/services/utils/normalizacion';
import { mensajeDeError } from './utils/error-api';

/** Lo que usa la descarga de la ficha en PDF. */
export type FichaPdf = Pick<FichaPersonajeService, 'generarPDF' | 'generarPDF_Conjuros' | 'generarPDF_Familiar' | 'generarPDF_Companero'>;

/**
 * Carga la ficha en PDF la primera vez que se descarga: `pdf-lib` y sus fuentes no van en el bundle inicial, que está en
 * el tope. Las pruebas dan aquí su doble.
 */
export const CARGAR_FICHA_PDF = new InjectionToken<() => Promise<FichaPdf>>('CARGAR_FICHA_PDF', {
    providedIn: 'root',
    factory: () => {
        const injector = inject(Injector);
        return async () => injector.get((await import('./ficha-personaje.service')).FichaPersonajeService);
    },
});

@Injectable({
    providedIn: 'root'
})
export class FichasDescargaBackgroundService {
    private readonly ERROR_AUTOCLOSE_MS = 4500;
    private readonly jobsSubject = new BehaviorSubject<FichasDescargaJobView[]>([]);
    private readonly closeTimers = new Map<string, number>();
    private sequence = 0;

    readonly jobs$ = this.jobsSubject.asObservable();

    private readonly cargarFichaPdf = inject(CARGAR_FICHA_PDF);

    descargarFichas(personaje: Personaje, opciones: FichasDescargaOpciones): void {
        const nombre = this.resolverNombrePersonaje(personaje);
        const id = `${Date.now()}-${++this.sequence}`;
        const opcionesNormalizadas = this.normalizarOpciones(opciones);
        const pj = this.normalizarPersonaje(personaje, nombre);

        this.pushJob({
            id,
            personajeNombre: nombre,
            estado: 'running',
            mensaje: `Generando las fichas de ${nombre}`,
        });

        void this.ejecutarTrabajo(id, pj, opcionesNormalizadas);
    }

    private async ejecutarTrabajo(id: string, personaje: Personaje, opciones: FichasDescargaOpciones): Promise<void> {
        try {
            const fichaSvc = await this.cargarFichaPdf();
            await fichaSvc.generarPDF(personaje);

            if (opciones.incluirConjuros && this.tieneConjuros(personaje))
                await fichaSvc.generarPDF_Conjuros(personaje);

            if (opciones.incluirFamiliares) {
                const familiares = toArray<FamiliarMonstruoDetalle>((personaje as any)?.Familiares);
                for (let i = 0; i < familiares.length; i++)
                    await fichaSvc.generarPDF_Familiar(personaje, familiares[i], i);
            }

            if (opciones.incluirCompaneros) {
                const companeros = toArray<CompaneroMonstruoDetalle>((personaje as any)?.Companeros);
                for (let i = 0; i < companeros.length; i++)
                    await fichaSvc.generarPDF_Companero(personaje, companeros[i], i);
            }

            this.removeJob(id);
        } catch (error: any) {
            const nombre = this.resolverNombrePersonaje(personaje);
            const motivo = this.resumirError(error);
            this.updateJob(id, {
                estado: 'error',
                mensaje: `No se pudieron generar las fichas de ${nombre}: ${motivo}`,
            });
            this.programarCierreError(id);
        }
    }

    private normalizarOpciones(opciones: FichasDescargaOpciones): FichasDescargaOpciones {
        return {
            incluirConjuros: !!opciones?.incluirConjuros,
            incluirFamiliares: !!opciones?.incluirFamiliares,
            incluirCompaneros: !!opciones?.incluirCompaneros,
        };
    }

    private normalizarPersonaje(personaje: Personaje, nombre: string): Personaje {
        return {
            ...personaje,
            Nombre: nombre,
            Conjuros: toArray((personaje as any)?.Conjuros),
            Sortilegas: toArray((personaje as any)?.Sortilegas),
            Familiares: toArray((personaje as any)?.Familiares),
            Companeros: toArray((personaje as any)?.Companeros),
        };
    }

    private resolverNombrePersonaje(personaje: Personaje): string {
        const nombre = `${personaje?.Nombre ?? ''}`.trim();
        return nombre.length > 0 ? nombre : 'personaje';
    }

    private tieneConjuros(personaje: Personaje): boolean {
        const conjuros = toArray((personaje as any)?.Conjuros);
        const sortilegas = toArray((personaje as any)?.Sortilegas);
        return conjuros.length > 0 || sortilegas.length > 0;
    }

    private resumirError(error: any): string {
        return mensajeDeError(error, 'Error no identificado');
    }

    private pushJob(job: FichasDescargaJobView): void {
        const next = [...this.jobsSubject.value, job];
        this.jobsSubject.next(next);
    }

    private updateJob(id: string, patch: Partial<FichasDescargaJobView>): void {
        const next = this.jobsSubject.value.map((job) => job.id === id ? { ...job, ...patch } : job);
        this.jobsSubject.next(next);
    }

    private removeJob(id: string): void {
        const timer = this.closeTimers.get(id);
        if (timer !== undefined) {
            clearTimeout(timer);
            this.closeTimers.delete(id);
        }
        const next = this.jobsSubject.value.filter((job) => job.id !== id);
        this.jobsSubject.next(next);
    }

    private programarCierreError(id: string): void {
        const prevTimer = this.closeTimers.get(id);
        if (prevTimer !== undefined)
            clearTimeout(prevTimer);

        const timer = window.setTimeout(() => {
            this.closeTimers.delete(id);
            this.removeJob(id);
        }, this.ERROR_AUTOCLOSE_MS);
        this.closeTimers.set(id, timer);
    }

}
