// Conferência do formulário de evento ANTES de enviar (feature 024, RF-026). É só aviso: a regra de verdade está no banco (`criar_evento`/`editar_evento`
// e as restrições das tabelas), que repete tudo. Mensagens claras, uma por campo, sem perder o que foi escrito.
import { MAX_DESCRICAO, MAX_LINK, MAX_LOCAL, MAX_OCORRENCIAS, MAX_TITULO } from "./limites";
import { ateMaximo, contarOcorrencias, dataValida } from "./repeticao";
import { linkValido } from "./texto";
import { REPETICOES, TIPOS_DE_EVENTO, type Repeticao, type TipoEvento } from "./tipos";

export type CamposDoEvento = {
  titulo: string;
  tipo: string;
  data: string;
  horaInicio: string;
  horaFim: string;
  diaInteiro: boolean;
  local: string;
  link: string;
  descricao: string;
  repeticao: string;
  repeteAte: string;
};

export type ErrosDoEvento = Partial<Record<keyof CamposDoEvento | "horario", string>>;

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validarEvento(c: CamposDoEvento): ErrosDoEvento {
  const erros: ErrosDoEvento = {};
  const titulo = c.titulo.trim();
  if (!titulo) erros.titulo = "Escreva o título do evento.";
  else if (titulo.length > MAX_TITULO) erros.titulo = `O título pode ter até ${MAX_TITULO} caracteres.`;

  if (!(TIPOS_DE_EVENTO as readonly string[]).includes(c.tipo)) erros.tipo = "Escolha o tipo do evento.";

  if (!c.data) erros.data = "Escolha a data.";
  else if (!dataValida(c.data)) erros.data = "Essa data não existe. Confira o dia e o mês.";

  if (!c.diaInteiro) {
    if (!HORA.test(c.horaInicio)) erros.horario = "Informe o horário de início (por exemplo, 19:00) ou marque \"Dia inteiro\".";
    else if (c.horaFim && !HORA.test(c.horaFim)) erros.horario = "O horário de fim não é válido.";
    else if (c.horaFim && c.horaFim === c.horaInicio) erros.horario = "O fim precisa ser depois do início.";
  }

  if (c.local.trim().length > MAX_LOCAL) erros.local = `O local pode ter até ${MAX_LOCAL} caracteres.`;
  if (c.link.trim()) {
    if (c.link.trim().length > MAX_LINK) erros.link = `O link pode ter até ${MAX_LINK} caracteres.`;
    else if (!linkValido(c.link.trim())) erros.link = "O link precisa começar com https://.";
  }
  if (c.descricao.length > MAX_DESCRICAO) erros.descricao = `A descrição pode ter até ${MAX_DESCRICAO} caracteres.`;

  if (!(REPETICOES as readonly string[]).includes(c.repeticao)) {
    erros.repeticao = "Escolha como o evento se repete.";
  } else if (c.repeticao !== "nao_repete") {
    if (!c.repeteAte) erros.repeteAte = "Escolha até quando o evento se repete.";
    else if (!dataValida(c.repeteAte)) erros.repeteAte = "Essa data final não existe.";
    else if (dataValida(c.data)) {
      if (c.repeteAte < c.data) erros.repeteAte = "A data final precisa ser depois da primeira data.";
      else if (c.repeteAte > ateMaximo(c.data)) erros.repeteAte = "A repetição pode durar no máximo um ano.";
      else if (contarOcorrencias(c.data, c.repeticao as Repeticao, c.repeteAte) > MAX_OCORRENCIAS) {
        erros.repeteAte = `Um evento pode ter até ${MAX_OCORRENCIAS} datas. Escolha uma data final mais próxima.`;
      }
    }
  }
  return erros;
}

export const temErros = (e: ErrosDoEvento): boolean => Object.keys(e).length > 0;
export type { TipoEvento };
