// Estado devolvido pela ação de gerar escalas (useActionState). Tudo serializável: a ação roda no
// servidor e o formulário (componente de cliente) só mostra o que recebeu.
import type { DiferencasDoTeste } from "./comparar-resultados";
import type { ProblemaDoPedido } from "./tipos";

export type VagaDoResultado = { rotulo: string; nome: string | null };

export type EscalaDoResultado = { data: string; escalaId: string | null; vagas: VagaDoResultado[] };

export type LimitacaoDoResultado = { data: string; vaga: string | null; motivo: string; gravidade: "limitacao" | "decisao_do_lider" };

export type ResultadoParaTela = {
  escalas: EscalaDoResultado[];
  limitacoes: LimitacaoDoResultado[];
  datasPuladas: string[];
  /** Datas com mais de um culto: a escala não foi ligada a nenhum (031, FR-020). */
  datasComVariosCultos: string[];
  /** Preferências que cederam, já em texto (acima do limite, família separada, Áudio incompleto...). */
  flexibilizacoes: string[];
  /** Quem ficou com zero participações no mês (inclusive as escalas já existentes). */
  semParticipacao: string[];
  /** Versão das regras com que esta geração foi feita (RF-025). */
  versaoRegras: { numero: number; publicadaEm: string };
};

export type EstadoGeracao = {
  /** "conferir": passo 5 (avisos e confirmação); "resultado": geração concluída. */
  etapa?: "conferir" | "resultado";
  erro?: string;
  erros?: ProblemaDoPedido[];
  alertas?: ProblemaDoPedido[];
  datasComRascunho?: string[];
  datasPublicadas?: string[];
  /** Valores digitados, para o formulário não se apagar (React 19 limpa os campos depois da ação). */
  valores?: {
    consulta: string; datas: string[]; evento: string; horario: string;
    /** Textos JSON dos campos escondidos (ministros e restrições), para o formulário reabrir igual. */
    ministros?: string; restricoes?: string;
  };
  resultado?: ResultadoParaTela;
};

/** Estado devolvido pelas ações das regras (useActionState): erros por campo, confirmação de consequência. */
export type EstadoRegra = {
  /** Mensagem geral. */
  erro?: string;
  info?: string;
  /** Erros de validação, em português, cada um com o campo (rótulo) quando houver. */
  errosDeRegra?: { campo: string | null; mensagem: string }[];
  /** Consequência de desativar/afrouxar uma obrigatória: a tela pede "Entendi, alterar". */
  confirmacao?: string;
  /** Assinatura dos campos enviados quando a confirmação foi pedida: a tela só a mostra enquanto os campos não mudam. */
  assinatura?: string;
};

// ===== Teste de regras (006) =====

export type LadoDoTesteParaTela = {
  escalas: { data: string; vagas: VagaDoResultado[] }[];
  limitacoes: LimitacaoDoResultado[];
  relatorio: { nome: string; participacoes: number; observacoes: string }[];
};

/** O resultado do teste já com nomes de pessoas (nunca identificadores), pronto para a tela. */
export type TesteParaTela = {
  versaoVigente: number;
  vigente: LadoDoTesteParaTela;
  edicao: LadoDoTesteParaTela;
  diferencas: DiferencasDoTeste;
};

export type EstadoTeste = {
  erro?: string;
  /** Erros em português (das regras em edição ou do pedido do teste). */
  erros?: { mensagem: string }[];
  resultado?: TesteParaTela;
};

// ===== Publicação e restauração das regras (006) =====

export type EstadoPublicar = {
  erro?: string;
  /** Erros de validação: a versão com erros não é publicada. */
  erros?: { mensagem: string }[];
  /** A edição é igual à vigente: pede confirmação antes de criar uma versão sem mudanças. */
  semAlteracoes?: boolean;
  /** A vigente mudou depois que a edição começou: mostra as diferenças e pede "Publicar mesmo assim". */
  baseMudou?: { baseNumero: number | null; vigenteNumero: number; diferencas: import("./diferencas").DiferencaDeRegra[] };
};

export type EstadoImportar = {
  erro?: string;
  /** Problemas do arquivo, em português, cada um com a regra e o campo: nada é importado. */
  erros?: { mensagem: string }[];
  /** Arquivo válido: as diferenças em relação à edição (ou à vigente), a confirmar. */
  diferencas?: import("./diferencas").DiferencaDeRegra[];
  origemDaComparacao?: "edicao" | "vigente";
  /** Já existe uma edição com alterações: importar a substituiria (a tela avisa antes de confirmar). */
  substituiEdicao?: boolean;
  /** O texto que foi validado: a tela só mostra o resultado enquanto o texto não muda. */
  texto?: string;
};

export type EstadoRestaurar = {
  erro?: string;
  /** Já existe uma versão em edição: ela será substituída, e a tela pede confirmação. */
  pedirConfirmacao?: boolean;
};
