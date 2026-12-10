import type { Metadata } from "next";
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
import { FormularioRecuperar } from "./formulario";

export const metadata: Metadata = { title: "Recuperar senha" };

export default async function PaginaRecuperar({ searchParams }: PageProps<"/recuperar-senha">) {
  const params = await searchParams;
  const erroInicial =
    params.erro === "link" ? "Este link expirou ou já foi usado. Peça um novo abaixo." : undefined;

  return (
    <>
      <h1 className="text-[28px] leading-tight">Recuperar senha</h1>
      <p>Informe o seu email e enviaremos um link para criar uma nova senha.</p>
      <p className="rounded-cartao border border-borda bg-superficie p-4 text-base">
        Se você entra com o <strong>Google</strong>, não precisa de senha: recupere o acesso pela
        sua própria conta Google.
      </p>
      <FormularioRecuperar erroInicial={erroInicial} />
      <p className="flex justify-center">
        <Link href="/entrar" className={classesBotao("link")}>
          Voltar para entrar
        </Link>
      </p>
    </>
  );
}
