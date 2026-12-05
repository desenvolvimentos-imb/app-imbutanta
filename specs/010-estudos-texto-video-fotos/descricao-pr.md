# Estudos com texto, vídeo e fotos (010)

> Rascunho da descrição do PR para `develop`. Apague este arquivo antes de abrir o PR, se não quiser que ele entre no repositório.

## Contexto

A igreja e os ministérios precisam publicar estudos para os membros lerem no celular, combinando texto, vídeo do YouTube e fotos. Só quem tem conta aprovada lê; o estudo é geral ou de um ministério, como os informativos (007).

## O que mudou

- **Banco**: 4 tabelas (`estudos`, `blocos_estudo`, `imagens_estudo`, `imagens_pendentes_estudo`), a visão `estudos_leitura` (`security_invoker`), as funções de acesso `pode_ler_estudo` e `pode_gerir_estudo`, as funções de escrita e de estado (`salvar_estudo`, publicar, despublicar, arquivar, desarquivar, excluir, `guardar_imagem_pendente_estudo`) e o gatilho que **arquiva os estudos publicados quando o ministério é desativado**. 6 migrações novas; `desativar_ministerio` não foi reescrita.
- **Telas**: lista com filtro, busca e "Carregar mais"; arquivados; leitura (texto primeiro, vídeo só ao tocar, galeria com ampliação); gestão; editor de blocos (subir, descer, remover, prévia, aviso ao sair com alterações); atalho na tela inicial.
- **Privacidade**: nenhuma requisição ao YouTube antes do toque (`youtube-nocookie`); nada de "quem leu".
- **Imagens**: reduzidas no navegador (foto ~200 KB, miniatura da capa ~40 KB), enviadas **uma por vez**, guardadas como pendentes e movidas ao salvar o estudo; rota `/estudos/[id]/imagem/[imagemId]` com o mesmo 404 para quem não pode ler e cache `private, max-age=31536000, immutable`, em binário (metade do tráfego do hexadecimal).
- Decisões novas: `docs/decisions/0017` e `0018`.

## Por quê

Acesso e permissões ficam **no banco** (RLS), não na tela: quem não pode ler recebe zero linhas e o mesmo "estudo não disponível", inclusive nas imagens. As funções de escrita são as únicas portas de gravação, com códigos de erro estáveis.

## Testes (o que cada camada prova)

- **pgTAP** (105 arquivos, 2497 testes): roda **como cada pessoa** (papel e JWT), nunca como dono do banco, que ignora a RLS. A RLS não dá erro, ela some com as linhas; por isso o teste compara o mapa de 13 atores × 10 estudos × 4 origens, e cada negação tem um controle positivo.
- **Vitest unitário** 996 e **integração** 254 (API real e gravações simultâneas).
- **Playwright** 312 verdes, 2 pulados (celular Pixel 7, sobre o build de produção).
- **Sabotagem** (T087, só no banco local, refeito depois): trocar `pode_ler_estudo` por `true`, `pode_gerir_estudo` por `true`, tirar a checagem de conta aprovada, abrir a política de `imagens_estudo` e tirar a conferência de dono da imagem pendente deixou vermelho, cada uma, o que a vigia (tabela completa nas Notas de `tasks.md`).
- Mapa de cobertura da matriz (§3 a §6) e dos critérios CS: nas Notas de `specs/010-estudos-texto-video-fotos/tasks.md`.

## Medições (produção local, perfil de celular da 009)

Lista com 200 estudos: 10 itens em 1,2 s. Estudo com 20 fotos e 3 vídeos: texto legível em 1,4 s. Foto de ~10 MB guardada com 193 a 203 KB.

## Não verificado

Em aparelho real: foto da câmera e HEIC, vídeo com o `sandbox` e o `referrerpolicy` escolhidos, barra do editor e botão Voltar. E humanos: CS-001 (≤ 10 min) e CS-011 (líderes reais).

## Checklist de acessibilidade e celular (telas novas)

- [x] axe sem violações em lista, arquivados, leitura (com a foto ampliada), gestão, editor, edição, prévia e formulário com erro, em 412 e 1280 px
- [x] Um `h1` por tela, títulos sem pular nível, nomes únicos de Subir, Descer e Remover por bloco
- [x] Alvos de pelo menos 44 px nos campos e botões do editor; contorno de foco visível
- [x] Sem rolagem horizontal a 360 px; vídeo na largura da tela
- [x] Galeria: Esc, setas, foco devolvido ao fechar; toda foto com texto alternativo obrigatório
- [x] Reordenar sem arrastar (botões)
- [ ] Conferência em iPhone e Android reais (pendente, acima)
