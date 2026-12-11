import type { Metadata } from "next";
import { GuiaDeInstalacao } from "@/components/GuiaDeInstalacao";
import { Pagina } from "@/components/padroes/Pagina";
import { exigirAcesso } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Instalar o app" };

// Guia de instalação (feature 025). Qualquer conta aprovada abre (a barreira de login é a do grupo `(app)`); quem decide o que mostrar é o aparelho:
// no computador a tela só explica, e no celular e no tablet ela abre já na combinação certa de sistema e navegador. A detecção acontece no navegador da pessoa.
export default async function PaginaInstalar() {
  await exigirAcesso("/instalar");
  return (
    <Pagina variante="leitura">
      <h1 className="text-[28px] leading-tight">Instalar o app</h1>
      <p className="text-base text-tinta-suave">Coloque o IM Butantã na tela inicial do seu celular ou tablet. É opcional: o app continua funcionando por inteiro no navegador.</p>
      <GuiaDeInstalacao />
    </Pagina>
  );
}
