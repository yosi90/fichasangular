import { Component, Type } from '@angular/core';
import { destinoEnTablist } from 'src/app/services/utils/teclado';
import { CampanasGestionEstado } from './campanas-gestion.estado';

export type PestanaCampana = 'politica' | 'jugadores' | 'historias' | 'poblaciones';

/**
 * La gestión de campañas de «Mi perfil» (lienzo «Rol: las vistas que faltan», vista 8): la lista de tarjetas de las
 * campañas que dirige la cuenta y, a la derecha, la cabecera de la campaña y cuatro pestañas internas (Política de
 * creación · Jugadores · Historias · Poblaciones, que se carga al abrirla). Solo pinta: el estado y las acciones son de `CampanasGestionEstado`, que provee
 * `UserProfileComponent`.
 */
@Component({
    selector: 'app-campanas-gestion',
    templateUrl: './campanas-gestion.component.html',
    styleUrls: ['./campanas-gestion.component.sass'],
    standalone: false
})
export class CampanasGestionComponent {
    readonly pestanas: readonly { id: PestanaCampana; etiqueta: string; }[] = [
        { id: 'politica', etiqueta: 'Política de creación' },
        { id: 'jugadores', etiqueta: 'Jugadores' },
        { id: 'historias', etiqueta: 'Historias' },
        { id: 'poblaciones', etiqueta: 'Poblaciones' },
    ];
    componentePoblaciones: Type<unknown> | null = null;

    constructor(readonly g: CampanasGestionEstado) { }

    /** Sin pestaña elegida (recién elegida la campaña), se ve la política. */
    get pestana(): PestanaCampana {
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
            void this.cargarPoblaciones();
            void this.g.abrirPoblacionesCampana(id);
        }
    }

    /** Lo que recibe «Poblaciones» (la misma referencia mientras no cambie la campaña). */
    get entradasPoblaciones(): Record<string, unknown> {
        const { id = 0, nombre = '' } = this.g.selectedCampaignSummary ?? {};
        if (this.entradasMemo?.['idCampana'] !== id || this.entradasMemo?.['campana'] !== nombre)
            this.entradasMemo = { idCampana: id, campana: nombre };
        return this.entradasMemo!;
    }
    private entradasMemo: Record<string, unknown> | null = null;

    private async cargarPoblaciones(): Promise<void> {
        this.componentePoblaciones ??= (await import('src/app/components/comercio/poblaciones-campana/poblaciones-campana.component')).PoblacionesCampanaComponent;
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
