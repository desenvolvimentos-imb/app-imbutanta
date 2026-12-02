// Atalhos para o que se faz com a versão em edição (testar, publicar, exportar...). Cada tela nova da
// funcionalidade acrescenta o seu atalho aqui.
import Link from "next/link";
import { classesBotao } from "./estilos-botao";

export function AcoesDaEdicaoLinks({ base }: { base: string }) {
  const itens: { href: string; texto: string }[] = [
    { href: "/nova", texto: "Nova regra" },
    { href: "/testar", texto: "Testar as regras" },
    { href: "/publicar", texto: "Publicar as regras" },
    { href: "/exportar", texto: "Exportar para uma IA" },
    { href: "/importar", texto: "Editar o JSON / importar de uma IA" },
  ];
  return itens.length === 0 ? null : (
    <nav aria-label="O que fazer com a edição" className="flex flex-col gap-2">
      {itens.map((i) => <Link key={i.href} href={`${base}${i.href}`} className={classesBotao("secundario")}>{i.texto}</Link>)}
    </nav>
  );
}
