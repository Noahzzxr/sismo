# Deploy 24/7 gratuito

O SISMO fica online sem depender de um PC ligado:

| Parte | Onde | Custo |
|---|---|---|
| Painel, API, WebSocket, coleta do Bluesky e agenda de tarefas | **Hugging Face Spaces** (Docker, CPU básica: 2 vCPU, 16 GB de RAM) | grátis |
| Banco PostgreSQL | **Supabase** (projeto em São Paulo, Transaction pooler, porta 6543) | grátis |
| Deploy automático e "manter acordado" | **GitHub Actions** | grátis |

## Por que o Hugging Face, e não Vercel, Render ou Railway

- O SISMO é um único app Django (as telas são templates do próprio Django), não um front separado. Por isso não há o que publicar na Vercel, que também não mantém processos rodando nem WebSocket.
- O modelo de sentimento (BERTweet, `pysentimiento`) usa cerca de 1 GB de RAM por processo:
  - o plano grátis do Render tem 512 MB e dorme após 15 minutos;
  - o Railway não tem mais plano grátis, só crédito de teste.
- O Space gratuito do Hugging Face tem RAM de sobra e roda o sistema completo.

## Como funciona

- **Contêiner** ([Dockerfile](../Dockerfile)): o modelo e os dados do NLTK são baixados no build. O script [scripts/iniciar_nuvem.sh](../scripts/iniciar_nuvem.sh):
  - roda o `migrate`;
  - sobe `run_jetstream` (coleta do Bluesky em tempo real) e `agenda_local` (YouTube, análise, tópicos e abalos), cada um reiniciado sozinho se cair;
  - sobe o painel com o Daphne na porta 7860.
- **Deploy a cada push na `main`** ([.github/workflows/deploy.yml](../.github/workflows/deploy.yml)):
  - roda [scripts/deploy_hf.py](../scripts/deploy_hf.py);
  - cria o Space, se ainda não existir;
  - copia os segredos do GitHub para os segredos do Space;
  - envia o código, e o Hugging Face reconstrói o contêiner. O primeiro build leva cerca de 10 minutos.
- **Manter acordado** ([.github/workflows/manter-acordado.yml](../.github/workflows/manter-acordado.yml)): o Space grátis dorme após 48 h sem visitas, então uma visita a cada 6 h o mantém ligado.
  - Pausa automática: o GitHub desliga workflows agendados depois de 60 dias sem commits. Se isso acontecer, reative em *Actions → Manter acordado → Enable workflow*.
- **Domínio**: o `settings.py` aceita sozinho o domínio do Space (variável `SPACE_HOST`) e o HTTPS do proxy. Não é preciso mexer em `ALLOWED_HOSTS`.

## Configuração (uma vez)

1. **Conta e token no Hugging Face**:
   - crie a conta em https://huggingface.co/join;
   - crie um token em *Settings → Access Tokens → Create new token*, do tipo **Write**.
2. **Segredos no GitHub**: no repositório, em *Settings → Secrets and variables → Actions*, crie os segredos e a variável abaixo. Os valores ficam criptografados e nunca aparecem no código.

| Nome | Tipo | Valor |
|---|---|---|
| `HF_TOKEN` | segredo | token *Write* do Hugging Face |
| `SECRET_KEY` | segredo | `python -c "import secrets; print(secrets.token_urlsafe(50))"` |
| `DATABASE_URL` | segredo | URL do Supabase (Transaction pooler, porta 6543) |
| `AUTHOR_HASH_SALT` | segredo | o **mesmo** do `.env` local. Se for outro, os autores já coletados deixam de bater |
| `BLUESKY_HANDLE`, `BLUESKY_APP_PASSWORD` | segredo | conta do Bluesky |
| `YOUTUBE_API_KEY` | segredo | chave da YouTube Data API v3 |
| `EMAIL_HOST`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `ALERT_EMAIL_TO` | segredo, opcional | SMTP para alertas por e-mail |
| `HF_SPACE` | **variável** | `seu-usuario-hf/sismo` |

3. **Primeiro deploy**: em *Actions → Deploy → Run workflow*. Depois disso, cada push na `main` publica sozinho.

Depois do deploy, o painel fica em `https://<usuario>-sismo.hf.space`.

## Cuidados

- **Não rode a coleta no PC ao mesmo tempo que a nuvem, usando o mesmo banco.** Os posts repetidos são descartados, mas o YouTube gastaria a cota duas vezes. Para abrir só o painel local, use o `INICIAR.bat` normalmente: a nuvem continua coletando.
- **O código do Space é público**, como o do GitHub. Os segredos não são.
- **Trocar uma senha**: atualize o segredo no GitHub e rode o workflow *Deploy* de novo.
- **Logs**: na página do Space, aba *Logs*.
