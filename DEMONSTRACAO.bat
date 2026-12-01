@echo off
rem SISMO - modo demonstracao: cria marcas ficticias com 30 dias de historico
rem e, opcionalmente, simula uma crise ao vivo.
setlocal
cd /d "%~dp0"
title SISMO - demonstracao

if exist "%~dp0python\python.exe" (
  set "PY=%~dp0python\python.exe"
) else if exist "%~dp0.venv\Scripts\python.exe" (
  set "PY=%~dp0.venv\Scripts\python.exe"
) else (
  echo Python nao encontrado. Veja docs\instalacao.md.
  pause
  exit /b 1
)
set "HF_HOME=%~dp0modelos\huggingface"
set "NLTK_DATA=%~dp0modelos\nltk_data"
if exist "%~dp0modelos\huggingface\hub" (
  set "HF_HUB_OFFLINE=1"
  set "TRANSFORMERS_OFFLINE=1"
)
set "PYTHONNOUSERSITE=1"
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"

"%PY%" manage.py migrate --noinput || (pause & exit /b 1)

echo.
echo  1 - Criar/recriar as marcas de demonstracao (30 dias de historico)
echo  2 - Simular uma crise ao vivo (deixe o INICIAR.bat aberto e o painel na tela)
echo  3 - Remover os dados da simulacao
echo  4 - Remover as marcas de demonstracao
echo.
set /p OP="Escolha (1-4): "

if "%OP%"=="1" "%PY%" manage.py popular_demo
if "%OP%"=="2" (
  set /p MARCA="Marca (ex.: lumen, voabem, mercato, pao-dourado, ifood): "
  set /p REDE="Rede da crise (bluesky, youtube ou ambas): "
  call "%PY%" manage.py simular --estacao %%MARCA%% --abalo-em 60s --fonte %%REDE%%
)
if "%OP%"=="3" "%PY%" manage.py simular --limpar
if "%OP%"=="4" "%PY%" manage.py popular_demo --limpar
pause
