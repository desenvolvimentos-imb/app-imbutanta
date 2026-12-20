// TEXTO DO AVISO DE FINALIDADE E DO ACEITE (feature 030, B-02, T002/T064). Consentimento específico decidido por Arthur: o aviso
// aparece ANTES de qualquer dado pessoal ser guardado; sem caixa pré-marcada; "Aceitar" e "Agora não" com peso equivalente.
// Mudou o texto? Suba `VERSAO_ATUAL_DO_AVISO` em `configuracao.ts`: o aceite anterior deixa de valer. Sem citação bíblica.
export const AVISO_DE_FINALIDADE = {
  titulo: "Guardar suas marcações e sua posição de leitura?",
  finalidade: [
    "Se você aceitar, o app guarda os versículos que você marcar, o capítulo onde você parou e a versão da Bíblia que você escolher como padrão, para mostrar isso a você em qualquer aparelho.",
    "Essas informações podem revelar sua convicção religiosa, que é um dado pessoal sensível. Por isso só são guardadas com o seu aceite, para uso pessoal na sua leitura.",
  ],
  quemVe: "Só você vê. Nem a liderança nem a administração do app têm acesso, e nada disso entra no histórico de atividades.",
  semAceitar: "Você pode ler a Bíblia e abrir referências sem aceitar. Nesse caso, nada seu é guardado.",
  retirar: "Para retirar o consentimento ou apagar tudo, use Meus dados, na seção Bíblia. A retirada vale daí em diante e você pode apagar o que já foi guardado.",
  aceitar: "Aceitar",
  recusar: "Agora não",
} as const;
