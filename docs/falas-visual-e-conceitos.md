# Falas — conceitos e parte visual do SISMO

Este texto complementa as [falas da apresentação](falas-apresentacao.md).

- **Parte A — Conceitos:** a **Pessoa 2** explica o que é menção, sentimento e crise. Use logo depois da parte 2 ("A solução") ou dentro da parte 4.
- **Parte B — Visual:** a **Pessoa 1** apresenta as telas e as decisões de design. Substitui a parte 3 ("Demonstração das telas").

O que está em *itálico e entre parênteses* é ação, não fala.

---

## Parte A — Os conceitos do SISMO (Pessoa 2, cerca de 3 min)

> Antes de mostrar as telas, vou explicar rapidamente os conceitos que o sistema usa.
>
> **Menção.** Menção é qualquer post ou comentário que fala da marca. Por exemplo, alguém escreve no Bluesky "o iFood atrasou meu pedido de novo", ou comenta num vídeo do YouTube sobre o Nubank. O sistema encontra essas menções procurando o nome da marca e os termos ligados a ela.
>
> **Sentimento.** Cada menção tem um tom: positivo, neutro ou negativo. "Amei o atendimento" é positivo, "o app travou de novo" é negativo e "vou pedir no iFood hoje" é neutro. Quem classifica é um modelo de inteligência artificial treinado com textos de redes sociais em português. Por isso ele entende gíria e abreviação, como "mt ruim" ou "travou dnv". Com isso, o sistema calcula a **taxa de negativos**, ou seja, quantas por cento das menções são reclamações.
>
> **Tópicos.** São os assuntos do momento. O sistema agrupa palavras que aparecem juntas com frequência. Se muita gente escreve "entrega", "atrasou" e "motoboy", isso vira o tópico "entrega atrasada". Ele também mostra quais assuntos estão crescendo, que costuma ser o primeiro sinal de problema.
>
> **Linha de base.** Para saber se algo é anormal, primeiro precisamos saber o que é normal. A linha de base é o comportamento da marca **no mesmo horário dos últimos 7 dias**. Muitas menções num domingo às oito da noite, quando todo mundo pede comida, é normal. O mesmo volume às quatro da manhã de uma terça não é.
>
> **Crise.** Uma crise, que no sistema chamamos de **abalo**, é quando a marca sai muito do normal. Isso acontece de dois jeitos: muito mais gente falando da marca do que o esperado, ou a mesma quantidade de menções com a proporção de reclamações disparando. Um exemplo real seria o aplicativo de um banco sair do ar e, em minutos, centenas de pessoas reclamarem ao mesmo tempo.
>
> **Índice de crise.** Para facilitar a leitura, o tamanho desse desvio vira um **índice de 0 a 10**, inspirado na escala de terremotos, por isso o nome SISMO. Perto de zero está tudo normal. Acima de 3,3, o sistema abre uma crise e dispara o alerta. Quanto mais perto de 10, mais grave.
>
> **Alarme falso.** Uma marca que recebe 2 menções por hora e de repente recebe 5 não está em crise. Por isso existe um desvio mínimo: com pouco volume, poucas menções a mais não disparam nada. E uma mesma crise gera um único alerta, e não um a cada 15 minutos.
>
> **Rede de origem.** Uma crise pode começar num lugar só, como um vídeo viral no YouTube. No total geral ela pode ficar escondida. Por isso o sistema analisa cada rede separadamente e também o total, e o alerta mostra **onde a crise começou**. Assim, a equipe sabe onde responder primeiro.
>
> **Ciclo da crise.** Toda crise passa por estados: **ativa** quando é detectada, **monitorando** quando o índice começa a cair, **pico secundário** se voltar a subir e **encerrada** quando tudo volta ao normal. Cada crise ganha um **relatório automático** e um **replay**, que mostra minuto a minuto como ela evoluiu.
>
> **Resumindo:** o SISMO lê o que falam da marca, entende se é elogio ou reclamação, aprende o que é normal em cada horário e avisa quando algo foge muito disso, dizendo em qual rede o problema começou.

---

## Parte B — O visual do sistema (Pessoa 1, cerca de 4 min)

*(Pessoa 2 conduz o mouse. Começar na Visão geral do iFood.)*

> Agora vamos mostrar as telas. O visual foi pensado para uma coisa: **entender a situação rápido**. A pergunta que a tela principal responde é "a marca está em crise agora?".
>
> **Visão geral.** No topo está o **índice de crise**, em destaque, e logo abaixo o contexto: volume de menções, sentimento ao longo do tempo e os assuntos principais.
>
> **Cor com significado.** Usamos uma única cor de destaque, o laranja, só para o que pede atenção: o que está selecionado, o que está ao vivo e o foco. Verde e vermelho aparecem **apenas em dados de sentimento**. Então, quando algo está vermelho na tela, o usuário sabe que é reclamação, e não decoração.
>
> **Acessível para daltônicos.** As redes sociais se diferenciam pela **forma** no gráfico, e não só pela cor. Uma pessoa daltônica consegue distinguir Bluesky de YouTube.
>
> **Gráficos interativos.** Os gráficos foram feitos com a biblioteca D3. Dá para **arrastar o mouse** sobre um trecho para dar zoom naquele período, e os outros gráficos acompanham a seleção. *(arrastar no gráfico)* As linhas têm o nome escrito direto nelas, sem uma legenda separada para ficar procurando.
>
> **Filtro de rede.** Dá para ver as duas redes juntas, só o Bluesky, só o YouTube ou as duas **lado a lado** para comparar. *(clicar em Lado a lado)*
>
> **Tipografia.** A fonte é a IBM Plex, com números que têm todos a mesma largura. Os valores ficam alinhados e fica fácil comparar números numa tabela.
>
> **Filtros que viram link.** A marca, a rede e o período ficam guardados no endereço da página. Se eu filtrar "iFood, só YouTube, últimos 7 dias" e mandar o link para alguém, a pessoa abre exatamente a mesma visão.
>
> **Tópicos e Comparativo.** *(abrir Tópicos)* Aqui estão os assuntos do momento e quais estão crescendo. *(abrir Comparativo)* E aqui as três marcas lado a lado: quem tem mais menções e mais reclamações.
>
> **Atalhos e conforto.** *(apertar Ctrl+K)* Com Ctrl+K abre uma barra de comando para ir a qualquer tela ou marca sem usar o mouse. *(trocar o tema)* E há tema claro e escuro.
>
> **Celular.** No celular, o menu vai para a parte de baixo, como num aplicativo, as tabelas escondem as colunas menos importantes e os botões têm o tamanho recomendado para o dedo. *(se der, mostrar no celular)*
>
> **Acessibilidade comprovada.** Testamos todas as telas, nos dois temas, com a ferramenta axe-core: **zero violações** das regras de acessibilidade WCAG 2.1, nível AA. Dá para usar tudo só pelo teclado, e sempre fica visível onde está o foco.
>
> **Relatórios.** *(abrir Relatórios)* Por fim, o sistema gera um relatório já formatado para imprimir em folha A4 ou exportar em planilha, para levar a uma reunião.
>
> Agora a [Pessoa 2] vai mostrar o que acontece **por dentro** e simular uma crise ao vivo.
