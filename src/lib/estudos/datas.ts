// Datas dos estudos: formato brasileiro e dia de São Paulo (RF-047). As funções são as mesmas dos
// avisos (uma regra só para "dia em São Paulo", "por extenso" e "hora"); aqui só se reexporta.
export {
  diaEmSaoPaulo,
  formatarDataAviso as formatarDataEstudo,
  formatarHoraAviso as formatarHoraEstudo,
  formatarDataHoraAviso as formatarDataHoraEstudo,
  FUSO,
} from "@/lib/avisos/datas";
