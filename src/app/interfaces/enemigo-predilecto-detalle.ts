/** Una aptitud de enemigo predilecto que lista al enemigo, con su paso (`Aptitudes` de `GET /enemigos-predilectos`). */
export interface EnemigoPredilectoAptitud {
    Id: number;
    Nombre: string;
    Paso: number;
}

export interface EnemigoPredilectoDetalle {
    Id: number;
    Nombre: string;
    /**
     * No está en la lista de todos (los siervos de Lolth): solo lo elige quien tenga una de sus `Aptitudes` (caché
     * `enemigos_predilectos` 2). Sin dato, `false`.
     */
    Solo_con_aptitud?: boolean;
    /** Las aptitudes que lo listan en sus `Enemigos_predilectos`, con su paso. Sin dato, ninguna. */
    Aptitudes?: EnemigoPredilectoAptitud[];
}
