// Atalhos para o que se faz com a versão em edição (testar, publicar, exportar...). Cada tela nova da
// funcionalidade acrescenta o seu atalho aqui. Lista com linhas dentro de um cartão (cada linha é um link inteiro).
import Link from "next/link";
import { Icone } from "./base/Icone";

export function AcoesDaEdicaoLinks({ base }: { base: string }) {
  const itens: { href: string; texto: string }[] = [
    { href: "/nova", texto: "Nova regra" },
    { href: "/testar", texto: "Testar as regras" },
    { href: "/publicar", texto: "Publicar as regras" },
    { href: "/exportar", texto: "Exportar para uma IA" },
    { href: "/importar", texto: "Editar o JSON / importar de uma IA" },
  ];
  return itens.length === 0 ? null : (
    <nav aria-label="O que fazer com a edição">
      <ul className="overflow-hidden rounded-cartao border border-borda bg-superficie">
        {itens.map((i, n) => (
          <li key={i.href} className={n > 0 ? "border-t border-linha-suave" : ""}>
            <Link
              href={`${base}${i.href}`}
              className="flex min-h-14 items-center gap-3 px-4 py-3 text-base font-bold text-tinta hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-marca"
            >
              <span className="min-w-0 flex-1">{i.texto}</span>
              <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
