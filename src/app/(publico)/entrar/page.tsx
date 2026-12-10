import type { Metadata } from "next";
import Link from "next/link";
import { BotaoGoogle } from "@/components/BotaoGoogle";
import { MensagemInfo } from "@/components/MensagemErro";
import { SeparadorOu } from "@/components/SeparadorOu";
import { classesBotao } from "@/components/estilos-botao";
import { caminhoVoltarSeguro } from "@/lib/auth/redirecionamento";
import { redirecionarSeLogado } from "@/lib/auth/sessao";
import { FormularioEntrar } from "./formulario";

export const metadata: Metadata = { title: "Entrar" };

const ERROS_DA_URL: Record<string, string> = {
  google: "Não foi possível entrar com o Google. Tente novamente.",
  link: "Este link expirou ou já foi usado. Entre com o seu email e senha ou peça um novo link.",
};

const INFOS_DA_URL: Record<string, string> = {
  senha: "A sua senha foi alterada. Entre com a nova senha.",
  excluida: "A sua conta e os seus dados foram excluídos.",
};

export default async function PaginaEntrar({ searchParams }: PageProps<"/entrar">) {
  await redirecionarSeLogado();

  const params = await searchParams;
  const voltarBruto = typeof params.voltar === "string" ? params.voltar : undefined;
  // Só guardamos o `voltar` se for um caminho interno seguro.
  const voltar = voltarBruto ? caminhoVoltarSeguro(voltarBruto, "") || undefined : undefined;
  const erroUrl = typeof params.erro === "string" ? ERROS_DA_URL[params.erro] : undefined;

  const infoUrl = typeof params.ok === "string" ? INFOS_DA_URL[params.ok] : undefined;

  return (
    <>
      <h1 className="text-[28px] leading-tight">Entrar</h1>
      <MensagemInfo texto={infoUrl} />
      <BotaoGoogle voltar={voltar} />
      <SeparadorOu />
      <FormularioEntrar voltar={voltar} erroInicial={erroUrl} />
      <p className="border-t border-borda pt-4 text-center text-tinta-suave">
        Ainda não tem conta?{" "}
        <Link href="/cadastrar" className="font-bold text-marca underline">
          Criar conta
        </Link>
      </p>
      <p className="flex justify-center">
        <Link href="/informativos-publicos" className={classesBotao("link")}>
          Ver informativos públicos
        </Link>
      </p>
    </>
  );
}
