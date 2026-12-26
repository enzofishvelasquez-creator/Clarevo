# Metas com imagem (D-077)

30/10/2026. Cada meta mostra uma imagem, na lista de metas e no alto da tela da meta.

## 1. O que a pessoa vê e faz

- **Sem escolher nada**, a meta mostra a imagem sugerida pelo nome: "Viagem de férias" mostra o barco no mar claro, "Troca do carro" o carro, "Entrada do imóvel" a casa. A reserva para imprevistos mostra sempre o porquinho. Sem pista no nome, aparece o caminho de terra entre os morros ("Objetivo"). A sugestão muda sozinha se o nome da meta mudar.
- **Para trocar**: na meta, "Mais ações", depois "Trocar imagem". A tela mostra a imagem atual e:
  - **Sugeridas**: a "Automática" (a do nome) e as 17 sugestões (Viagem, Porquinho, Carro, Moto, Casa, Reforma, Estudos, Casamento, Bebê, Tecnologia, Saúde, Futuro, Pet, Dívidas, Negócio, Festa e Objetivo; Moto, Reforma, Dívidas, Negócio e Festa entraram com D-092);
  - **Sua foto**: "Escolher uma foto" abre a galeria do celular (o seletor do sistema; só a foto escolhida chega ao app). O app recorta em 16:9 quando o aparelho oferece, reduz o lado maior para 1080 px em JPEG e manda (até 300 KB). Com foto, aparecem "Escolher outra foto" e "Tirar a foto".
- Na Família, todas as pessoas do espaço veem a imagem; trocar segue a mesma regra de editar a meta (quem só vê não troca).

Palavras que puxam cada sugestão: `packages/core/src/goal-images.ts` (`GOAL_IMAGES`), testadas em `packages/core/test/goal-images.test.ts`. Desde D-092 vale a pista que aparece primeiro no nome ("Casamento na praia" é o casamento), palavras de contexto ("entrada", "futuro") só valem sem uma pista mais forte e palavras de só guardar ("guardar", "poupança") ficam por último (`docs/43_METAS_MAIS_COMUNS.md`).

## 2. Fotos sugeridas

Nas telas, a sugestão da reserva se chama "Porquinho", nunca "cofrinho" nem "caixinha": são nomes de produtos de bancos, e a Clarevo não usa nomes de produtos financeiros (o roteiro de telas recusa essas palavras).

As sugestões são fotos da Unsplash com uso gratuito (Licença Unsplash: uso livre, inclusive comercial, sem exigir crédito; damos o crédito aqui mesmo assim). Escolhidas em 31/10/2026 com o filtro "Grátis" (nenhuma do Unsplash+), conferindo na página de cada uma "Uso gratuito sob a Licença da Unsplash", sem rosto de pessoa em destaque e sem marca ou texto legível no tamanho do app.

Cada foto está em `apps/app/assets/metas/<chave>.jpg` (recortada em 16:9 pelo centro, 1080 x 608 px, de 45 a 152 KB; 1,71 MB as 17) e em `apps/app/src/lib/goal-image-assets.ts`. Baixadas de `images.unsplash.com`. Sugestão sem foto no app aparece como o ícone do tema sobre o azul da marca (avião, porquinho, carro e assim por diante).

| Sugestão | Foto | Autoria e link |
|---|---|---|
| Viagem | Barco em mar raso e claro, com recifes ao fundo (Praia de Antunes, Maragogi, AL) | Alex Braga, [unsplash.com/photos/rhV28yBkzcY](https://unsplash.com/photos/rhV28yBkzcY) |
| Porquinho | Porquinho de guardar moedas | Braňo, [unsplash.com/photos/heYdDdq0cbE](https://unsplash.com/photos/heYdDdq0cbE) |
| Carro | Carro na estrada, visto de cima | Hyundai Motor Group, [unsplash.com/photos/Ax5hexSdvCg](https://unsplash.com/photos/Ax5hexSdvCg) |
| Casa | Varanda de uma casa laranja, com mesa de madeira e muro baixo (Caraíva, Porto Seguro, BA) | Linoleum Creative Collective, [unsplash.com/photos/C6ikMoTpBc4](https://unsplash.com/photos/C6ikMoTpBc4) |
| Estudos | Livros abertos lado a lado | Patrick Tomasso, [unsplash.com/photos/Oaqk7qqNh_c](https://unsplash.com/photos/Oaqk7qqNh_c) |
| Casamento | Duas alianças | Sandy Millar, [unsplash.com/photos/8vaQKYnawHw](https://unsplash.com/photos/8vaQKYnawHw) |
| Bebê | Sapatinhos de bebê | Elsa Lilja, [unsplash.com/photos/xlkuA0VQshU](https://unsplash.com/photos/xlkuA0VQshU) |
| Tecnologia | Notebook, celular e café sobre uma mesa | Unsplash, [unsplash.com/photos/NuFUbftUu_s](https://unsplash.com/photos/NuFUbftUu_s) |
| Saúde | Tapete de exercício com toalha e halteres | Andrea Stuart, [unsplash.com/photos/zBYG9kzN-8s](https://unsplash.com/photos/zBYG9kzN-8s) |
| Futuro | Sol baixo sobre os morros, refletido na água (Florianópolis, SC) | Ivan Cheremisin, [unsplash.com/photos/c2QPjWR4teA](https://unsplash.com/photos/c2QPjWR4teA) |
| Pet | Cachorro olhando para a câmera | Alvan Nee, [unsplash.com/photos/Nms-W0u4J7c](https://unsplash.com/photos/Nms-W0u4J7c) |
| Objetivo | Caminho de terra entre morros, com um vale ao fundo (Gonçalves, MG) | Rafael Vianna Croffi, [unsplash.com/photos/hcmdtrkhXl8](https://unsplash.com/photos/hcmdtrkhXl8) |
| Moto | Moto estacionada ao pôr do sol | Jan Kopřiva, [unsplash.com/photos/Y2i5PHCeMik](https://unsplash.com/photos/Y2i5PHCeMik) |
| Reforma | Rolo pintando uma parede de azul | Theme Photos, [unsplash.com/photos/Cl-OpYWFFm0](https://unsplash.com/photos/Cl-OpYWFFm0) |
| Dívidas | Pilhas de moedas, da menor para a maior | Kamil, [unsplash.com/photos/894I850Hyl0](https://unsplash.com/photos/894I850Hyl0) |
| Negócio | Banca de feira com cebolas, tomates e pimentões (Paraipaba, CE) | Samuel Costa Melo, [unsplash.com/photos/5k2VCE77Td0](https://unsplash.com/photos/5k2VCE77Td0) |
| Festa | Balões transparentes com confete | Sarah Hopt, [unsplash.com/photos/CmFYYDG_7DY](https://unsplash.com/photos/CmFYYDG_7DY) |

Observações da escolha:

- **As cinco do Brasil** (Viagem, Casa, Objetivo, Futuro e Negócio; D-142, primeira leva da brasilidade, `docs/56_BRASILIDADE.md`, proposta A): trocadas em 26/12/2026. A busca foi feita pelo navegador, na conta do Enzo, sem entrar em conta da Unsplash e sem baixar nada, com o filtro de foto gratuita e horizontal: 20 candidatas, 4 por tema, só fotos com o lugar no Brasil escrito na página, "Uso gratuito sob a Licença da Unsplash" conferido em cada página (nenhuma do Unsplash+), sem rosto em destaque e sem marca ou texto legível. O Enzo escolheu uma por tema numa folha com as 20 lado a lado. Saíram Santorini (Viagem), a casa de subúrbio (Casa), a trilha na montanha com neve (Objetivo), o nascer do sol sobre o mar (Futuro) e a vitrine (Negócio).
  - **Casa**: há uma plaquinha na porta que não se lê no tamanho do app.
  - **Objetivo**: é uma estrada de terra, não uma trilha a pé; o texto alternativo diz "caminho de terra". O recorte foi um pouco mais abaixo do centro, para o caminho aparecer.
  - **Futuro**: a página não deixa claro se é nascer ou pôr do sol; o texto alternativo diz só "sol baixo".
  - **Negócio**: é um close dos produtos de uma banca de feira, porque as fotos de banca inteira tinham preço, letreiro ou rosto.
  - Regiões: três do Nordeste (AL, BA e CE), uma do Sudeste (MG) e uma do Sul (SC).
- **As cinco de D-092** (Moto, Reforma, Dívidas, Negócio e Festa): escolhidas em 10/11/2026 pelo navegador, na conta do Enzo, com o filtro "Free" e conferindo "Uso gratuito sob a Licença da Unsplash" em cada página; tamanho "Large" (1920 px), recortadas e reduzidas como as outras.
- **Moto**: as primeiras fotos da busca mostravam a marca no tanque; ficou uma em contraluz, ao pôr do sol, sem marca legível.

- **Saúde**: as fotos de tênis de corrida com uso gratuito mostravam marca (no tênis ou na garrafa); ficou o tapete de exercício com toalha e halteres, sem marca.
- **Carro**: a foto é da conta oficial de uma montadora na Unsplash, com a mesma licença das outras. Vista de cima, sem logotipo nem placa legível.
- **Tecnologia**: o nome do notebook, embaixo da tela, não se lê no tamanho do app.
- Para trocar uma foto: escolher outra com o filtro "Grátis", baixar de `images.unsplash.com`, recortar e reduzir do mesmo jeito, trocar o arquivo, o texto alternativo (`alt` em `GOAL_IMAGES`) e a linha desta tabela.

## 3. Onde a foto da pessoa fica

Decisão de Enzo (30/10/2026): **guardada na Clarevo**, para aparecer em todos os aparelhos e na Família.

- Fica no próprio banco (tabela `goal_images`, migração 0021), não num serviço de arquivos à parte, para seguir as mesmas regras de permissão e de exclusão de todo o resto: quem lê o espaço lê a foto; ela sai quando a pessoa troca a imagem, exclui a meta ou exclui a conta (o espaço apagado leva a meta e a foto junto).
- O banco confere o tipo pelos primeiros bytes (JPEG, PNG ou WebP) e o tamanho (até 300 KB), não confia no que o app diz.
- Custo: nenhum serviço novo. Cada foto ocupa até 300 KB do banco; mil metas com foto somam até cerca de 300 MB, dentro do plano Pro do Supabase (8 GB de banco incluídos). O plano gratuito tem 500 MB, que bastam para o piloto.
- Privacidade: a política (seção 3.2) ganhou um parágrafo, e a pergunta 43 do resumo para o advogado trata de fotos com terceiros e crianças.

## 4. Como está montado

| Parte | Onde |
|---|---|
| Catálogo, sugestão pelo nome, conferência da foto | `packages/core/src/goal-images.ts` |
| Banco | `supabase/migrations/20261030000002_metas_imagem.sql` (0021): `goal_images`, `set_goal_image` (escrever), `goal_photo` (ler a foto), gatilho que apaga a imagem com a meta. Testes em `supabase/tests/99y_metas_imagem.sql` |
| App | `apps/app/src/components/goal-image.tsx` (a imagem), `apps/app/src/app/meta/[id]/imagem.tsx` (a tela), `apps/app/src/lib/goal-photo.ts` (galeria e redução com `expo-image-picker` e `expo-image-manipulator`) |
| Ponta a ponta | `apps/app/test/goal-images-api.int.test.ts` (`npm run test:api`) |

Os pacotes `expo-image-picker` e `expo-image-manipulator` têm parte nativa: o app das lojas precisa de um build novo (EAS) para ter a galeria; no app da web já funciona.
