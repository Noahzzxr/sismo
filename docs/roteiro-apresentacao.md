# Roteiro da apresentação

## Antes do dia

- **Deixe a coleta rodando por pelo menos 7 dias.** O índice de crise compara o volume atual com o mesmo horário nos 7 dias anteriores. Com menos histórico a linha de base fica fraca e o painel mostra poucos dados.
  - `INICIAR.bat` sobe o servidor, o Jetstream (Bluesky ao vivo) e o agendador (busca no Bluesky, YouTube, análise e detecção de crises).
  - Se o computador reiniciar, abra o `INICIAR.bat` de novo.
- Na véspera, confira se o painel mostra menções recentes das três marcas (iFood, Nubank e Correios).
- Teste uma vez a crise simulada (passo 3 abaixo) e limpe em seguida.

## No dia

1. **Abrir o sistema.** Dê dois cliques no `INICIAR.bat` e acesse http://127.0.0.1:8000.
   - Sem internet na sala: `INICIAR.bat --sem-coleta` abre só o painel, com os dados já coletados.
2. **Mostrar os dados reais.** Mostre a Visão geral, as Marcas, os Tópicos e o Comparativo. Use o filtro de fonte (Combinado, Bluesky, YouTube, Lado a lado) e selecione um trecho arrastando o gráfico.
3. **Simular uma crise ao vivo.** Abra o `DEMONSTRACAO.bat` e escolha a opção **1**.
   - O padrão é iFood, com a crise começando no YouTube.
   - Em cerca de 1 minuto o volume e o sentimento negativo sobem. O alerta aparece na tela e a crise surge na aba Crises, com a rede de origem.
   - Abra a crise para mostrar o relatório automático e o replay.
4. **Relatórios.** Gere o relatório (impressão A4 ou CSV).
5. **API.** Se perguntarem, mostre a documentação em http://127.0.0.1:8000/api/docs/.

## Depois da apresentação

Rode o `DEMONSTRACAO.bat`, opção **2**, ou o comando `python manage.py simular --limpar`. Isso apaga só os posts e as crises simulados; os dados reais ficam.

## Se algo der errado

| Problema | O que fazer |
|---|---|
| Painel vazio | Confira se o `INICIAR.bat` está aberto e se há internet. Sem internet, use `--sem-coleta`. |
| Porta 8000 ocupada | Feche a outra janela do `INICIAR.bat` ou reinicie o computador. |
| A crise simulada não aparece | Espere de 1 a 2 minutos; o agendador precisa estar rodando (não use `--sem-coleta` para simular). |
| Sobrou crise simulada no painel | `DEMONSTRACAO.bat`, opção 2. |

## Área administrativa

O Django Admin fica em http://127.0.0.1:8000/admin/. Use-o para mostrar o modelo de dados (marcas, textos, métricas e crises).
