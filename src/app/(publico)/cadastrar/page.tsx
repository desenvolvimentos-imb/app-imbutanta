import type { Metadata } from "next";
import Link from "next/link";
import { BotaoGoogle } from "@/components/BotaoGoogle";
import { SeparadorOu } from "@/components/SeparadorOu";
import { redirecionarSeLogado } from "@/lib/auth/sessao";
import { listarMinisteriosAtivos } from "@/lib/ministerios/consultas";
import { listarPaises } from "@/lib/telefone/paises";
import { FormularioCadastro } from "./formulario";

export const metadata: Metadata = { title: "Criar conta" };

export default async function PaginaCadastrar() {
  await redirecionarSeLogado();
  // Ministérios ativos para a pessoa marcar (lista pública de nome e descrição; vazia = não aparece).
  const ministerios = await listarMinisteriosAtivos();

  return (
    <>
      <h1 className="text-[28px] leading-tight">Criar conta</h1>
      <FormularioCadastro
        ministerios={ministerios}
        paises={listarPaises()}
        topoDoPasso1={
          <>
            <BotaoGoogle />
            <SeparadorOu />
          </>
        }
      />
      <p className="text-center text-sm text-tinta-suave">
        Ao criar a conta, você concorda com os{" "}
        <Link href="/termos" className="font-semibold text-marca underline">
          Termos de Uso
        </Link>{" "}
        e a{" "}
        <Link href="/privacidade" className="font-semibold text-marca underline">
          Política de Privacidade
        </Link>
        .
      </p>
      <p className="text-center">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-semibold text-marca underline">
          Entrar
        </Link>
      </p>
    </>
  );
}
