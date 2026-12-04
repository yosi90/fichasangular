export interface ConjuroCatalogItem {
    Id: number;
    Nombre: string;
    /** Solo los descriptores (`GET /descriptores`, caché `descriptores_conjuros` 2): las dotes sin las que no se usa un
     * conjuro con él ([Incarnum] pide Moldear conjuros de incarnum). */
    Dotes_requeridas?: { Id: number; Nombre: string; }[];
}

export interface SubdisciplinaCatalogItem extends ConjuroCatalogItem {
    id_disciplina: number;
}
