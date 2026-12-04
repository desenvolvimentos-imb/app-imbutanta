// Datas dos estudos: formato brasileiro e dia de São Paulo (RF-047). As funções são as mesmas dos
// informativos (uma regra só para "dia em São Paulo", "por extenso" e "hora"); aqui só se reexporta.
export {
  diaEmSaoPaulo,
  formatarDataInformativo as formatarDataEstudo,
  formatarHoraInformativo as formatarHoraEstudo,
  formatarDataHoraInformativo as formatarDataHoraEstudo,
  FUSO,
} from "@/lib/informativos/datas";
