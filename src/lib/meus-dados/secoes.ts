// Textos de cada seção de "Meus dados" (RF-002, RF-006): para que o app guarda aquilo e o que a pessoa faz para corrigir ou apagar. Os mesmos
// textos vão para a tela e para os dois arquivos. `caminhos` lista as telas citadas, para um teste conferir que elas existem (research.md, D13).
import type { IdSecao } from "./tipos";

export type DefSecao = {
  id: IdSecao;
  titulo: string;
  paraQueServe: string;
  comoCorrigirOuApagar: string;
  caminhos: string[];
};

export const SECOES: DefSecao[] = [
  {
    id: "conta",
    titulo: "Dados da conta",
    paraQueServe:
      "Identificam você no app e permitem o login. O sexo é usado para compor as vozes das escalas do Louvor e o telefone, para líderes e administradores entrarem em contato sobre escalas.",
    comoCorrigirOuApagar:
      "Edite nome, sexo e telefone em Minha conta. O e-mail é o login e não muda. Para apagar tudo, use Excluir conta.",
    caminhos: ["/conta"],
  },
  {
    id: "ministerios",
    titulo: "Ministérios e pedidos de entrada",
    paraQueServe: "Mostram de quais ministérios você participa e os pedidos que fez para entrar, para que os líderes montem as escalas.",
    comoCorrigirOuApagar: "Peça ao líder do ministério para sair dele, ou cancele um pedido em Meus ministérios. Para apagar tudo, use Excluir conta.",
    caminhos: ["/meus-ministerios"],
  },
  {
    id: "escalas",
    titulo: "Escalas",
    paraQueServe:
      "Registram as vagas em que você foi escalado, as respostas que deu e os pedidos de troca em que aparece, para organizar a escala de cada ministério.",
    comoCorrigirOuApagar:
      "Responda ou peça troca em Minhas escalas. Para apagar, peça ao líder do ministério ou use Excluir conta. Nos pedidos de troca não aparece a outra pessoa.",
    caminhos: ["/minhas-escalas"],
  },
  {
    id: "disponibilidade",
    titulo: "Disponibilidade",
    paraQueServe: "Guardam as datas em que você disse estar disponível ou não, e suas observações, para os líderes montarem as escalas.",
    comoCorrigirOuApagar:
      "Altere suas respostas em Disponibilidade enquanto a consulta estiver aberta; depois, peça ao líder do ministério. Para apagar tudo, use Excluir conta.",
    caminhos: ["/disponibilidade"],
  },
  {
    id: "quiz",
    titulo: "Resultados do quiz",
    paraQueServe: "Guardam sua pontuação em cada quiz de estudo (acertos, total e data), para você acompanhar seu resultado. O app não guarda as alternativas que você marcou.",
    comoCorrigirOuApagar: "Os resultados não podem ser editados. Para apagá-los, use Excluir conta.",
    caminhos: ["/estudos"],
  },
  {
    id: "conteudos",
    titulo: "Conteúdos que você criou",
    paraQueServe: "Indicam os informativos e estudos que você criou (só o título e a data), para saber quem cuida de cada conteúdo.",
    comoCorrigirOuApagar:
      "Edite ou arquive em Informativos ou Estudos; ou peça a um administrador. Ao excluir a conta, os conteúdos continuam na igreja, sem o seu nome.",
    caminhos: ["/informativos", "/estudos"],
  },
];
