// "Abrir conversa no WhatsApp": só um link para o aparelho de quem toca. O app NÃO envia mensagens (ADR 0021). Aparece apenas para quem decide.
import { classesBotao } from "./estilos-botao";

type Props = { nome: string; telefone: string; whatsapp: string; /** Na tabela o telefone já está na coluna Contato: só o link. */ apenasLink?: boolean };

export function AcaoWhatsApp({ nome, telefone, whatsapp, apenasLink = false }: Props) {
  return (
    <div className="flex flex-col gap-2">
      {!apenasLink && (
        <p className="text-base text-tinta">
          <span className="text-sm text-tinta-suave">Telefone: </span>
          <span>{telefone}</span>
        </p>
      )}
      <a
        href={whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Abrir conversa no WhatsApp com ${nome}`}
        className={`${classesBotao("secundario")} text-center`}
      >
        Abrir conversa no WhatsApp
      </a>
    </div>
  );
}
