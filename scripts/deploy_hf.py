"""
Publica o SISMO num Space Docker do Hugging Face (gratuito, 16 GB de RAM).

Roda na GitHub Action .github/workflows/deploy.yml a cada push na main:
1. cria o Space (se ainda não existir);
2. copia os segredos do GitHub para os segredos do Space (nunca ficam no código);
3. envia o código; o Hugging Face reconstrói o contêiner sozinho.

Variáveis de ambiente: HF_TOKEN (token "write"), HF_SPACE ("usuario/nome") e os segredos do app.
"""
import os
import re
import sys
from pathlib import Path

from huggingface_hub import HfApi

RAIZ = Path(__file__).resolve().parent.parent
SEGREDOS = [
    "SECRET_KEY", "DATABASE_URL", "AUTHOR_HASH_SALT",
    "BLUESKY_HANDLE", "BLUESKY_APP_PASSWORD", "YOUTUBE_API_KEY",
    "EMAIL_HOST", "EMAIL_HOST_USER", "EMAIL_HOST_PASSWORD", "ALERT_EMAIL_TO",
]
OBRIGATORIOS = ["SECRET_KEY", "DATABASE_URL", "AUTHOR_HASH_SALT"]
CABECALHO = """---
title: SISMO
emoji: 📈
colorFrom: blue
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
---

"""


def dominio(space):
    return re.sub(r"[^a-z0-9]+", "-", space.replace("/", "-").lower()).strip("-") + ".hf.space"


def main():
    token, space = os.environ.get("HF_TOKEN"), os.environ.get("HF_SPACE", "").strip()
    faltando = [n for n in ["HF_TOKEN", "HF_SPACE", *OBRIGATORIOS] if not os.environ.get(n)]
    if faltando:
        sys.exit(f"Faltam segredos/variáveis no GitHub: {', '.join(faltando)}")

    api = HfApi(token=token)
    api.create_repo(space, repo_type="space", space_sdk="docker", exist_ok=True)
    url = f"https://{dominio(space)}"

    for nome in SEGREDOS:
        if os.environ.get(nome):
            api.add_space_secret(space, nome, os.environ[nome])
    variaveis = {
        "DEBUG": "False",
        "SENTIMENT_BACKEND": "pysentimiento",
        "SISMO_FONTE_DADOS": "api",
        "QUAKE_PER_SOURCE": "True",
        "SITE_URL": url,
    }
    if os.environ.get("EMAIL_HOST"):
        variaveis["EMAIL_BACKEND"] = "django.core.mail.backends.smtp.EmailBackend"
    for nome, valor in variaveis.items():
        api.add_space_variable(space, nome, valor)

    # O Space lê a configuração do cabeçalho YAML do README (só na cópia enviada para lá).
    readme = RAIZ / "README.md"
    readme.write_text(CABECALHO + readme.read_text(encoding="utf-8"), encoding="utf-8")
    api.upload_folder(
        repo_id=space, repo_type="space", folder_path=str(RAIZ),
        commit_message=f"Deploy {os.environ.get('GITHUB_SHA', 'manual')[:7]}",
        ignore_patterns=[".git/*", ".github/*", ".venv/*", "node_modules/*", "dist/*", "modelos/*",
                         "staticfiles/*", "docs/img/*", "db.sqlite3*", ".env", "**/__pycache__/*"],
        delete_patterns=["*", "!.gitattributes"],
    )
    print(f"Publicado. Painel: {url}  (o primeiro build leva ~10 min)")


if __name__ == "__main__":
    main()
