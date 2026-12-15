# Brasilidade no Clarevo (estudo e proposta para o Enzo, 15/12/2026)

Pedido do Enzo (15/12/2026): "sabe o que eu sinto falta no mercado? Um app com a cara do Brasil, brasilidade. Como podemos adicionar toques de brasilidade ao nosso app? Estude o assunto, e me apresente uma proposta."

Esta é a proposta; nada foi mudado no app.

## (a) Resumo para o Enzo

- **Por dentro, o Clarevo já é brasileiro.** Tem Pix, boleto, dia útil com feriados nacionais, 13º, IPVA e IPTU nas contas do ano, MEI e fiado no Negócio, e reconhece feira, sacolão e açougue.
- **Por fora, ainda parece um app de qualquer lugar.** O exemplo mais claro: a imagem sugerida para uma meta de viagem mostra as casas brancas de Santorini, na Grécia.
- **A proposta tem 8 toques.** Cada um troca algo genérico por algo daqui, sem enfeite a mais (D-139), sem mexer no logotipo nem nas cores da marca e sem estereótipo.
- **Primeira leva, sem custo e num PR só:**
  - o jeito de falar;
  - "fechou no azul";
  - fotos do Brasil nas metas;
  - palavras daqui no reconhecimento das categorias.
- **Segunda leva, com ilustração:** ilustrações brasileiras originais e bandeirinhas ao concluir uma meta. Precisa de uma pessoa ilustradora, e contratar é decisão do Enzo.

## (b) O que o estudo achou

- **A pesquisa:**
  - Quase todos os trabalhos sobre brasilidade no design tratam de moda, estamparia, móveis e design gráfico; não há estudo de referência sobre brasilidade em telas de app.
  - Os trabalhos acadêmicos tratam a brasilidade como um conjunto de códigos culturais escolhidos, não como uma essência fixa.
  - Também citam a fauna, a flora, o dia a dia e a diversidade regional como as fontes mais usadas, porque cada região tem o seu repertório (fontes no fim).
- **Conclusão para o Clarevo:** a brasilidade vem de escolhas pequenas e repetidas (o jeito de falar, as cenas, as datas do ano, as palavras) e não de uma "cara" única.
- **O que o app já tem:**
  - Pix e boleto, com leitura do código no aparelho.
  - O aviso de dia útil, que conta os feriados nacionais.
  - O 13º, o Imposto de Renda, o IPVA, o IPTU e o material escolar no card "Neste mês" de Aprender.
  - As contas do ano.
  - MEI, DAS e fiado no Negócio.
  - As palavras "feira", "sacolão", "açougue", "quitanda" e "mercearia" na sugestão de categoria.
  - Valores em R$ e datas no formato dd/mm.
  - A demonstração do negócio é o "Sacolé da Maria".
- **O que destoa:**
  - **Fotos das metas:** viagem é Santorini, casa é um sobrado de subúrbio norte-americano e objetivo é uma trilha entre montanhas com neve. Entre as palavras que puxam a imagem de viagem estão "grécia", "europa" e "disney", e falta "nordeste" ou "serra".
  - **O tom:** em alguns lugares soa de manual ("Meta alcançada", "Nenhuma meta ainda").
  - **Os estados vazios** são só texto.

## (c) Princípios (o que vale para todos os toques)

1. **O Brasil do dia a dia, não o de cartão-postal.** Feira, padaria, ponto de ônibus, varal, laje, quintal, praia de rio e de mar, rodoviária, festa na rua. Ficam de fora o futebol, o samba, o papagaio e o carnaval como enfeite.
2. **Todas as regiões e todas as pessoas.** Norte, Nordeste, Centro-Oeste, Sudeste e Sul; cidade grande e cidade pequena; pessoas de idades, cores e corpos diferentes.
3. **Sem verde e amarelo da bandeira.** As cores continuam azul, lima e o texto escuro, a identidade da marca (`docs/marca`). Nos últimos anos o verde e amarelo pode ser lido como posição política, e o Clarevo é para todo mundo.
4. **O jeito de falar, sem gíria forçada.** Palavras que todo mundo usa e que não envelhecem rápido. Nada que só uma região entende ("bah", "oxente", "uai") e nada de "mano" ou "top". O texto continua neutro de gênero.
5. **Sem empurrar consumo.** Natal, Dia das Mães e Black Friday entram como planejamento, nunca como convite a comprar.
6. **Um toque por vez (D-139).** Cada toque troca algo genérico; nenhum é enfeite a mais.
7. **Original.** Nada copiado de outro app, de obra de artista ou de marca.

## (d) Propostas

### A. O jeito de falar (primeira leva)

Um guia curto de voz em `docs/` e a revisão das frases de sucesso, de estado vazio e de confirmação. Exemplos:

| Hoje | Proposta |
|---|---|
| "Meta alcançada" (selo) | "Meta batida" |
| "Meta concluída." | "Meta concluída. Você chegou lá." |
| "Nenhuma meta ainda" | "Nenhuma meta ainda. Que tal começar por uma reserva?" (sem recomendar produto) |
| "Nada anotado em outubro ainda." | "Outubro ainda está em branco." |
| Contas do mês todas pagas | "Tudo pago por aqui neste mês." |

As frases que protegem não mudam: "não é saldo", quem vê, o que é apagado e o que é estimativa.

**Sai da tela:** nada; só troca palavra. **Esforço:** pequeno.

### B. "Fechou no azul" (primeira leva, decisão do Enzo)

"Fechar o mês no azul" é como muita gente diz que sobrou dinheiro, e o azul é a cor da marca.

- **Mês fechado com diferença positiva:** o primeiro cartão de "Seu mês em 30 segundos" diz "Outubro fechou no azul", com o valor e o "não é saldo" de sempre.
- **Mês fechado com diferença negativa:** a frase fica neutra ("Outubro fechou com R$ 300,00 a mais de saída"). Nunca "no vermelho" e nunca cor de alerta.
- **Mês em andamento:** não muda.

**Risco:** alguém ler "no azul" como saldo na conta do banco; por isso o "não é saldo" continua ao lado. **Esforço:** pequeno, com teste.

### C. Fotos do Brasil nas metas (primeira leva)

Trocar as fotos sugeridas por cenas brasileiras com licença livre e crédito, como as de hoje (`docs/33_METAS_COM_IMAGEM.md`):

| Meta | Foto proposta |
|---|---|
| Viagem | uma praia ou uma serra brasileira |
| Casa | uma casa brasileira com varanda ou muro baixo |
| Objetivo | uma trilha numa chapada ou serra brasileira |
| Futuro | nascer do sol num lugar daqui |
| Festa | bandeirinhas de festa |
| Negócio | uma banca de feira ou uma pequena loja de rua |

As palavras ganham "nordeste", "praia", "serra", "chapada", "interior" e "rodoviária", e perdem "disney".

**Sai da tela:** as fotos de fora. **Esforço:** pequeno. A escolha das fotos pode ser feita no navegador, como as cinco da D-092.

### D. Palavras daqui no reconhecimento das categorias (primeira leva)

Na sugestão de categoria ao anotar por frase, no WhatsApp, no Telegram e na importação de extrato, entram:

| Categoria | Palavras novas |
|---|---|
| Transporte | "busão", "lotação", "van", "mototáxi", "barca", "balsa", "trem", "BRT" |
| Moradia | "botijão", "gás de cozinha", "diarista", "faxina" |
| Mercado | "rancho" e "compras do mês" |
| Lazer | "marmita", "quentinha", "pastel", "açaí", "salgado", "boteco" e "buteco" |

Cada palavra entra com teste. **Sai da tela:** nada; menos categoria para corrigir à mão. **Esforço:** pequeno.

### E. Ilustrações brasileiras originais nos estados vazios (segunda leva)

Uma pessoa ilustradora brasileira desenha 6 a 8 cenas simples do dia a dia, de regiões diferentes, só com as cores da marca, para:
- Movimentos vazio;
- Metas vazia;
- A pagar sem contas;
- Família;
- Negócio;
- a primeira conta.

O texto desses estados encurta, porque a imagem já diz.

**Pedido para quem desenhar:**
- traço simples, sem rostos detalhados;
- funcionar no tema escuro;
- SVG leve;
- uma cena por região ao longo do conjunto;
- nada de cartão-postal.

**Sai da tela:** parte do texto dos estados vazios. **Esforço:** médio, com o custo da ilustração.

### F. Bandeirinhas ao concluir uma meta (segunda leva)

Quando a pessoa toca em "Concluir meta" (é escolha dela; continua sem comemoração automática, como manda `goals.ts`), uma faixa curta de bandeirinhas em azul e lima atravessa o alto da tela por um segundo.

- Com "reduzir movimento" ligado no aparelho, aparece parada.
- O leitor de tela ouve só "Meta concluída".
- As bandeirinhas são de festa de rua do país todo, não só de junho.

**Sai da tela:** nada; é um momento só. **Esforço:** pequeno, depois do desenho.

### G. O calendário brasileiro no Resumo (terceira leva, depois do teste com pessoas)

O card "Neste mês" de Aprender já existe. A proposta é uma linha no Resumo só em poucas semanas do ano, com link para o tema e no máximo 3 vezes (`useOnceHint`). Exemplos:

- **Dezembro de 2026:** "O 20/12 cai num domingo: a 2ª parcela do 13º vem até sexta, 18/12." A regra vem da Lei nº 4.749/1965, já citada em Aprender.
- **Janeiro:** "IPVA, IPTU e material escolar chegam agora. Já estão nas contas do ano?"

**Sai da tela:** nada de forma permanente; a linha some depois da época. **Esforço:** pequeno a médio.

### H. A demonstração com o Brasil inteiro (quando houver tempo)

Nomes fictícios e situações de várias regiões na demonstração e nos exemplos das calculadoras. Exemplos: o salão da Joana em Belém, a feira do Seu Antônio em Caruaru, o transporte escolar em Goiânia. Continuam fictícios e identificados como demonstração.

## (e) Ordem sugerida

1. **Primeira leva, um PR, sem custo:** A, B, C e D.
2. **Segunda leva, com ilustração:** E e F.
3. **Terceira leva:** G, depois de testar com pessoas. H quando houver tempo.

## (f) Como saber se deu certo

No teste com pessoas (`docs/15`), com 5 pessoas de regiões diferentes:
- "Esse app parece feito para você? Por quê?"
- a reação a "fechou no azul";
- a reação às fotos das metas;
- a reação a uma ilustração.

Se alguém de uma região não se reconhecer, a cena ou a palavra muda.

## (g) Para o Enzo decidir

1. Aprovar a primeira leva (A, B, C e D).
2. "Fechou no azul": sim ou não.
3. Contratar uma pessoa ilustradora para a segunda leva (E e F). O custo e a escolha da pessoa ficam com o Enzo.

## Fontes

- [Arcos Design (UERJ), artigo sobre brasilidade no design gráfico](https://www.e-publicacoes.uerj.br/arcosdesign/article/download/71083/44308/252884)
- [FAU USP, trabalho sobre brasilidade e design](https://fauforma2016.fau.usp.br/assets/eduardo_camillo.pdf)
- [Repositório UFG, estudo sobre estamparia com fauna, flora e cultura brasileiras](https://repositorio.bc.ufg.br//bitstreams/17515e07-fd00-46ba-8928-21b2d316cd60/download)
- [Lei nº 4.749/1965, pagamento do 13º (Planalto)](https://www.planalto.gov.br/ccivil_03/leis/l4749.htm)
- [Gazeta SP, datas do 13º em 2026 (2ª parcela até 18/12, porque o dia 20 cai num domingo)](https://www.gazetasp.com.br/economia/13o-salario-de-2026-tem-primeira-parcela-ate-30-de-novembro-e-segunda-deve-ser-antecipada-para-18-de-dezembro/)
- No próprio repositório: `packages/core/src/goal-images.ts`, `docs/33_METAS_COM_IMAGEM.md`, `packages/core/src/importar/categorias.ts`, `packages/core/src/learn/epoca.ts` e `packages/core/src/dia-util.ts`.
