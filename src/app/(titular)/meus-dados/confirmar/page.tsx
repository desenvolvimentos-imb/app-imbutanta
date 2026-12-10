import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmarComGoogle, ConfirmarComSenha } from "@/components/ConfirmarIdentidade";
import { Pagina } from "@/components/padroes/Pagina";
import { exigirAcesso } from "@/lib/auth/sessao";
import { formatoValido } from "@/lib/meus-dados/consultas";
import { lerSituacaoEntrada, type MetodoEntrada } from "@/lib/meus-dados/sessao-recente";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Confirmar identidade" };

export default async function PaginaConfirmar({ searchParams }: { searchParams: Promise<{ formato?: string; meio?: string }> }) {
  const perfil = await exigirAcesso("/meus-dados/confirmar");
  const { formato: pedido, meio } = await searchParams;
  const formato = formatoValido(pedido) ? pedido : "";

  // O meio é o da sessão atual; quem tem os dois meios de acesso pode escolher o outro.
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const provedores = new Set((user?.identities ?? []).map((i) => i.provider));
  const doisMeios = provedores.has("email") && provedores.has("google");
  const atual = (await lerSituacaoEntrada()).metodo;
  const escolhido: MetodoEntrada = meio === "password" || meio === "oauth" ? meio : atual;
  const outro: MetodoEntrada = escolhido === "password" ? "oauth" : "password";
  const sufixo = formato ? `formato=${formato}&` : "";

  return (
    <Pagina variante="estreita">
      <h1 className="text-[28px] leading-tight">Confirmar identidade</h1>
      <p className="text-base">Para baixar seus dados, confirme que é você.</p>
      <p className="text-base text-tinta-suave">
        Conta: <strong>{perfil.email}</strong>
      </p>
      {escolhido === "password" ? <ConfirmarComSenha formato={formato} /> : <ConfirmarComGoogle formato={formato} />}
      {doisMeios && (
        <Link href={`/meus-dados/confirmar?${sufixo}meio=${outro}`} className="inline-flex min-h-11 items-center text-base font-medium text-marca underline">
          Confirmar de outro jeito
        </Link>
      )}
      <Link href="/meus-dados" className="inline-flex min-h-11 items-center text-base font-medium text-marca underline">
        Cancelar e voltar
      </Link>
    </Pagina>
  );
}
