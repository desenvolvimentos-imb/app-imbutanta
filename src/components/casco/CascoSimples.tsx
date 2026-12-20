// Moldura mínima para telas logadas de quem NÃO tem conta aprovada ("Meus dados", feature 014): sem navegação do app, só o conteúdo com as mesmas margens
// e o mesmo limite de largura do casco. As larguras de contêiner ficam em `casco/` e `padroes/` (teste `sem-larguras-proprias`).
// Traz só o atalho da Bíblia (030): sem navegação do app, mas a leitura vale para qualquer situação de conta.
import { AtalhoBiblia } from "./AtalhoBiblia";

export function CascoSimples({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-[90rem] flex-1 flex-col gap-4 px-4 py-6 lg:px-8">
      <div className="flex justify-end">
        <AtalhoBiblia />
      </div>
      {children}
    </main>
  );
}
