// "Abrir conversa no WhatsApp": só um link para o aparelho de quem toca. O app NÃO envia mensagens (ADR 0021). Aparece apenas para quem decide.
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "./estilos-botao";

type Props = {
  nome: string;
  telefone: string;
  whatsapp: string;
  /** `icone`: só o glifo discreto, para tabelas do computador (o telefone já está na coluna ao lado). `botao`: botão com texto e telefone, para o painel e o celular. */
  variante?: "botao" | "icone";
};

export function AcaoWhatsApp({ nome, telefone, whatsapp, variante = "botao" }: Props) {
  const nomeAcessivel = `Abrir conversa no WhatsApp com ${nome}`;
  if (variante === "icone") {
    // Alvo de toque de 44 px (o desenho é pequeno, o toque não); o nome acessível continua completo, com o nome da pessoa.
    return (
      <a
        href={whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={nomeAcessivel}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-marca hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
      >
        <Icone nome="whatsapp" tamanho={22} />
      </a>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-base text-tinta">
        <span className="text-sm text-tinta-suave">Telefone: </span>
        <span>{telefone}</span>
      </p>
      <a
        href={whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={nomeAcessivel}
        className={`${classesBotao("secundario")} text-center`}
      >
        Abrir conversa no WhatsApp
      </a>
    </div>
  );
}
