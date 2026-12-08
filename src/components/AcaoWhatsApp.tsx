// "Abrir conversa no WhatsApp": só um link para o aparelho de quem toca. O app NÃO envia mensagens (ADR 0021). Aparece apenas para quem decide.
import { classesBotao } from "./estilos-botao";

type Props = { nome: string; telefone: string; whatsapp: string };

export function AcaoWhatsApp({ nome, telefone, whatsapp }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-base text-slate-900">
        <span className="text-sm text-slate-700">Telefone: </span>
        <span>{telefone}</span>
      </p>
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
