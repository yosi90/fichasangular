import { Pipe, PipeTransform } from '@angular/core';
import { ConManual, ManualesDeLaCampana } from 'src/app/services/utils/manuales-campana';

/** `{{ dote | marcaManual: manuales }}`: «Manual no admitido» si la campaña no admite su manual y se puede elegir igualmente; `''`, si no. */
@Pipe({
    name: 'marcaManual',
    standalone: false
})
export class MarcaManualPipe implements PipeTransform {
    transform(elemento: ConManual | null | undefined, manuales: ManualesDeLaCampana | null | undefined): string {
        return manuales?.saltable ? manuales.marca(elemento) : '';
    }
}
