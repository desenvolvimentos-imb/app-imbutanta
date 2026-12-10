# Resposta visual ao toque: medição antes e depois (funcionalidade 023)

Medido com `scripts/auditoria/medir-resposta.ts` em servidor de produção, celular (Pixel 7), rede de "conexão móvel comum"
(latência de 150 ms, 1,6 Mbps) e CPU 4x mais lenta, com a conta fictícia do seed local. Mediana de 5 toques por tela.
Dados completos em `resposta-visual-antes.json` e `resposta-visual-depois.json`.

| Tela        | Primeiro sinal (antes) | Primeiro sinal (depois) | Conteúdo (antes) | Conteúdo (depois) |
| ----------- | ---------------------- | ----------------------- | ---------------- | ----------------- |
| Estudos     | 210 ms                 | 8 ms                    | 210 ms           | 206 ms            |
| Informativos| 197 ms                 | 21 ms                   | 197 ms           | 190 ms            |
| Ministérios | 530 ms                 | 20 ms                   | 530 ms           | 543 ms            |
| Escalas     | 189 ms                 | 22 ms                   | 189 ms           | 201 ms            |

"Primeiro sinal" é o tempo entre o toque e a primeira mudança visível (marca no item ou esqueleto). Antes da funcionalidade
não havia sinal algum: o primeiro sinal era a própria tela nova.

## Conclusão

- **O atraso de percepção caiu de 190 a 530 ms para 8 a 22 ms** em todas as telas medidas, dentro da meta de 100 ms (RF-031).
- **O tempo real das telas não mudou** (diferenças de poucos milissegundos, dentro da variação normal): a funcionalidade não
  tornou nada mais lento nem mais rápido. A espera vinha da própria tela chegar, e o que faltava era resposta visual.
- Limite desta medição: o banco é o Supabase local, bem mais rápido que o de produção. Em produção a espera real é maior
  (perto de 1 segundo, como relatado), então o ganho de percepção é ainda mais evidente. O primeiro sinal não depende do
  servidor, por isso não muda.

## Peso e consultas

- Código enviado ao navegador (todos os arquivos de script do build, comprimidos): 534 KB antes e 546 KB depois (+11,7 KB, +2,2%).
  Estilos comprimidos: 10,0 KB antes e 10,7 KB depois (+0,7 KB). Não há biblioteca de animação nova.
- Nenhuma consulta nova ao banco: `git diff develop -- supabase/` está vazio e os arquivos novos não acessam o Supabase.
