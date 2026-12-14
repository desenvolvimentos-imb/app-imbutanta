// Os três botões grandes de uma data (021, RF-026): Disponível, Indisponível e Sem resposta, cada um com ícone E texto. São
// `<input type="radio">` de verdade (transparentes, por cima do cartão: assim o toque e o `check()` dos testes acertam o próprio campo) dentro de um cartão-botão: teclado, leitor de tela e envio do
// formulário funcionam como antes, e o nome acessível de cada opção continua sendo só o texto ("Disponível" etc.).
import { Icone, type NomeDoIcone } from "@/components/base/Icone";

const OPCOES: { valor: string; rotulo: string; icone: NomeDoIcone }[] = [
  { valor: "disponivel", rotulo: "Disponível", icone: "confirmar" },
  { valor: "indisponivel", rotulo: "Indisponível", icone: "fechar" },
  { valor: "", rotulo: "Sem resposta", icone: "ajuda" },
];

export function OpcoesDeDisponibilidade({ nome, atual }: { nome: string; atual: string }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {OPCOES.map((o) => (
        <label
          key={o.rotulo}
          className="relative flex min-h-[72px] cursor-pointer flex-col items-center justify-center gap-1 rounded-opcao border-2 border-borda-controle bg-superficie px-1 py-2 text-center text-sm font-bold leading-tight text-tinta has-checked:border-marca has-checked:bg-marca has-checked:font-extrabold has-checked:text-na-marca has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-marca has-disabled:cursor-default has-disabled:opacity-70"
        >
          <input type="radio" name={nome} value={o.valor} defaultChecked={atual === o.valor} className="absolute inset-0 z-10 m-0 size-full cursor-pointer opacity-0 disabled:cursor-default" />
          <Icone nome={o.icone} tamanho={22} />
          {o.rotulo}
        </label>
      ))}
    </div>
  );
}
