import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { CambioDePuntos, ComoEsta } from 'src/app/interfaces/como-esta';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';
import { NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { ChipDeEstado, chipsDeEstado, estaMuerto, resumenDeGastado, seDesangra } from 'src/app/services/utils/como-esta';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { ApuntarEstadosComponent } from '../como-esta/apuntar-estados.component';
import { ApuntarPuntosComponent } from '../como-esta/apuntar-puntos.component';
import { AvisoDeApunteComponent } from '../como-esta/aviso-de-apunte.component';
import { CambiarEstadoComponent } from '../como-esta/cambiar-estado.component';
import { DescansarComponent } from '../como-esta/descansar.component';
import { PuntosDeGolpeComponent } from '../como-esta/puntos-de-golpe.component';
import { VentanaApuntarComponent } from '../como-esta/ventana-apuntar.component';
import { DelGrupo } from './a-varios';
import { ApuntarAVariosComponent } from './apuntar-a-varios.component';
import { DescansaGrupoComponent } from './descansa-grupo.component';

type Ventana = { que: 'puntos'; quien: DelGrupo; empiezaEn: keyof CambioDePuntos; } | { que: 'estados' | 'descansar'; quien: DelGrupo; } | { que: 'varios' | 'descansan'; };

/** «Grupo» de la gestión de una campaña: cómo está cada uno, de un vistazo, y apuntarlo sin abrir su ficha. Solo para el máster. */
@Component({
    selector: 'app-grupo-campana',
    templateUrl: './grupo-campana.component.html',
    styleUrls: ['./grupo-campana.component.sass'],
    imports: [MatIconModule, MatMenuModule, ApuntarAVariosComponent, ApuntarEstadosComponent, ApuntarPuntosComponent, AvisoDeApunteComponent, CambiarEstadoComponent,
        DescansaGrupoComponent, DescansarComponent, PuntosDeGolpeComponent, VentanaApuntarComponent],
})
export class GrupoCampanaComponent implements OnChanges {
    @Input({ required: true }) idCampana!: number;
    @Input() campana = '';
    /** Con la campaña archivada se mira y no se apunta. */
    @Input() archivada = false;
    @Input() alInvitar: () => void = () => undefined;

    grupo: DelGrupo[] | null = null;
    error = '';
    ventana: Ventana | null = null;
    /** El estado que se cambia, de los que tiene. */
    chip: ChipDeEstado | null = null;
    /** El último en el que se ha apuntado algo: lo suyo se puede deshacer. */
    ultimo: DelGrupo | null = null;
    private peticion = 0;

    constructor(private sesiones: SesionesService, private navegacion: NavegacionRolService, private puerta: SubidaNivelPuertaService) { }

    ngOnChanges(cambios: SimpleChanges): void {
        if (!cambios['idCampana'])
            return;
        this.grupo = this.ventana = this.ultimo = null;
        void this.cargar();
    }

    async cargar(): Promise<void> {
        const esta = ++this.peticion;
        this.error = '';
        try {
            const todos = await this.sesiones.comoEstan(this.idCampana);
            if (esta !== this.peticion)
                return;
            this.grupo = todos.map((p) => {
                const suyo: DelGrupo = {
                    id: p.idPersonaje, nombre: p.nombre, pnj: p.pnj, clases: p.clases.map((c) => `${c.nombre} ${c.nivel}`).join(' / '),
                    cuaderno: new CuadernoComoEsta(this.sesiones, p.idPersonaje, p.comoEsta, p.sesion, (respuesta) => {
                        if (!respuesta)
                            return;
                        this.ultimo = suyo;
                        // Si su ficha está abierta en otra pestaña.
                        this.puerta.subidaHecha(p.idPersonaje);
                    }, p.admiteCambios),
                };
                return suyo;
            });
        } catch (error) {
            if (esta === this.peticion)
                this.error = mensajeDeError(error, 'No se ha podido leer cómo está el grupo.');
        }
    }

    get tablas(): { titulo: string; quienes: DelGrupo[]; }[] {
        return [{ titulo: 'Los personajes', quienes: (this.grupo ?? []).filter((p) => !p.pnj) }, { titulo: 'PNJ', quienes: (this.grupo ?? []).filter((p) => p.pnj) }]
            .filter((t) => t.quienes.length > 0);
    }

    /** Si se puede apuntar daño o curación (API 1.134.0). */
    get admiteCambios(): boolean {
        return !this.archivada && !!this.grupo?.some((p) => p.cuaderno.admiteCambios);
    }

    readonly muerto = (como: ComoEsta): boolean => estaMuerto(como);
    readonly desangrandose = (como: ComoEsta): boolean => seDesangra(como);
    readonly chips = (como: ComoEsta): ChipDeEstado[] => chipsDeEstado(como);

    gastado(como: ComoEsta): string {
        return resumenDeGastado(como).map((g) => g.texto).join(' · ');
    }

    /** «Paladín 13 · Sin sesión abierta». */
    bajoElNombre(p: DelGrupo): string {
        return [p.clases, p.cuaderno.haySesion ? '' : 'Sin sesión abierta'].filter(Boolean).join(' · ');
    }

    abrirFicha(p: DelGrupo): void {
        this.navegacion.abrir({ clase: 'personaje', id: p.id });
    }

    abrir(ventana: Ventana): void {
        this.chip = null;
        this.ventana = ventana;
        if ('quien' in ventana) {
            ventana.quien.cuaderno.limpiar();
            void ventana.quien.cuaderno.prepararSesion();
        }
    }

    cerrar(): void {
        this.ventana = null;
    }

    /** Lo de un toque del menú: la sesión que abriría se dice antes, en la misma línea del menú. */
    async apuntar(p: DelGrupo, que: { estable: true; } | { muerto: true; }): Promise<void> {
        this.ultimo = p;
        await p.cuaderno.apuntar(() => que);
    }
}
