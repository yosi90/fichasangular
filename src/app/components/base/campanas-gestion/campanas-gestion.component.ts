import { Component, Type } from '@angular/core';
import { destinoEnTablist } from 'src/app/services/utils/teclado';
import { CampanasGestionEstado, PestanaAparte } from './campanas-gestion.estado';

export type PestanaCampana = 'politica' | 'jugadores' | 'historias' | PestanaAparte;

/**
 * La gestión de campañas de «Mi perfil» (lienzo «Rol: las vistas que faltan», vista 8): la lista de tarjetas de las
 * campañas que dirige la cuenta (y las suyas que dirige la aventura, solo con su grupo) y, a la derecha, la cabecera de la campaña y sus pestañas (Política de creación ·
 * Jugadores · Grupo · Historias · Poblaciones · Tesoros; «Grupo» y las dos últimas se cargan al abrirlas). Solo pinta: el estado y las acciones
 * son de `CampanasGestionEstado`, que provee `UserProfileComponent`.
 */
@Component({
    selector: 'app-campanas-gestion',
    templateUrl: './campanas-gestion.component.html',
    styleUrls: ['./campanas-gestion.component.sass'],
    standalone: false
})
export class CampanasGestionComponent {
    private readonly todas: readonly { id: PestanaCampana; etiqueta: string; }[] = [
        { id: 'politica', etiqueta: 'Política de creación' },
        { id: 'jugadores', etiqueta: 'Jugadores' },
        { id: 'grupo', etiqueta: 'Grupo' },
        { id: 'historias', etiqueta: 'Historias' },
        { id: 'poblaciones', etiqueta: 'Poblaciones' },
        { id: 'tesoros', etiqueta: 'Tesoros' },
    ];
    private readonly soloElGrupo = this.todas.filter((p) => p.id === 'jugadores');
    /** El componente de cada pestaña que se carga al abrirla. */
    componentesAparte: Partial<Record<PestanaCampana, Type<unknown>>> = {};

    constructor(readonly g: CampanasGestionEstado) { }

    /** En una suya que dirige la aventura, solo el grupo: lo demás no es suyo. */
    get pestanas(): readonly { id: PestanaCampana; etiqueta: string; }[] {
        return this.g.selectedCampaignIsOwnAdventure ? this.soloElGrupo : this.todas;
    }

    /** Sin pestaña elegida (recién elegida la campaña), se ve la política. */
    get pestana(): PestanaCampana {
        if (this.g.selectedCampaignIsOwnAdventure && !this.g.isCreatingCampaign)
            return 'jugadores';
        if (this.g.isCampaignWorkspacePeopleStories)
            return this.g.campaignWorkspaceTab === 'usuarios' ? 'jugadores' : this.g.campaignWorkspaceTab;
        return 'politica';
    }

    /** «Campaña · Máster · 4 jugadores». */
    get lineaTipo(): string {
        if (this.g.isCreatingCampaign)
            return 'Campaña · Nueva';
        const partes = ['Campaña'];
        const rol = this.g.selectedCampaignActorRole;
        if (rol)
            partes.push(this.g.getCampaignRoleLabel(rol, this.g.selectedCampaignSummary?.isOwner === true));
        const jugadores = this.g.selectedCampaignMembers.filter((member) => member.isActive && member.campaignRole !== 'master').length;
        if (this.g.selectedCampaignDetail)
            partes.push(jugadores === 1 ? '1 jugador' : `${jugadores} jugadores`);
        return partes.join(' · ');
    }

    abrirPestana(pestana: PestanaCampana): void {
        const id = this.g.selectedCampaignSummary?.id;
        if (!id || pestana === this.pestana)
            return;
        if (pestana === 'politica')
            void this.g.abrirConfiguracionCampana(id);
        else if (pestana === 'jugadores')
            void this.g.abrirUsuariosCampana(id);
        else if (pestana === 'historias')
            void this.g.abrirHistoriasCampana(id);
        else {
            void this.cargarAparte(pestana);
            void this.g.abrirPestanaAparte(id, pestana);
        }
        // En lo estrecho no caben todas: la elegida, a la vista.
        setTimeout(() => document.getElementById(`campanas-pestana-${pestana}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    }

    /** Lo que reciben «Grupo», «Poblaciones» y «Tesoros» (la misma referencia mientras no cambie la campaña). */
    get entradasAparte(): Record<string, unknown> {
        const { id = 0, nombre = '' } = this.g.selectedCampaignSummary ?? {};
        const grupo = this.pestana === 'grupo' ? { archivada: this.g.selectedCampaignDetail?.archivada === true, alInvitar: this.alInvitar } : {};
        const entradas = { idCampana: id, campana: nombre, ...grupo };
        if (!this.entradasMemo || Object.keys({ ...this.entradasMemo, ...entradas }).some((clave) => this.entradasMemo![clave] !== (entradas as Record<string, unknown>)[clave]))
            this.entradasMemo = entradas;
        return this.entradasMemo!;
    }
    private readonly alInvitar = (): void => this.abrirPestana('jugadores');
    private entradasMemo: Record<string, unknown> | null = null;

    private async cargarAparte(pestana: PestanaAparte): Promise<void> {
        this.componentesAparte[pestana] ??= pestana === 'grupo'
            ? (await import('src/app/components/sesiones/grupo/grupo-campana.component')).GrupoCampanaComponent : pestana === 'tesoros'
            ? (await import('src/app/components/botin/tesoros-campana/tesoros-campana.component')).TesorosCampanaComponent
            : (await import('src/app/components/comercio/poblaciones-campana/poblaciones-campana.component')).PoblacionesCampanaComponent;
    }

    /** Flechas, Inicio y Fin en la fila de pestañas (patrón `tablist`). */
    moverPestana(event: KeyboardEvent): void {
        const actual = this.pestanas.findIndex((p) => p.id === this.pestana);
        const destino = destinoEnTablist(event.key, actual, this.pestanas.length);
        if (destino === null)
            return;
        event.preventDefault();
        const id = this.pestanas[destino].id;
        this.abrirPestana(id);
        const boton = (event.currentTarget as HTMLElement | null)?.parentElement?.querySelector<HTMLElement>(`#campanas-pestana-${id}`);
        boton?.focus();
    }
}
