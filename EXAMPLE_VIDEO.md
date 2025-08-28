# Exemplo: Como usar gravação de vídeo com Playwright MCP

## Comando atualizado com gravação de vídeo

Agora você pode gravar vídeos automaticamente quando usar traces:

```bash
# Seu comando original (sem modificações necessárias)
node cli.js --no-sandbox --save-trace --viewport-size=1920,1080 --output-dir=mcp_results --headless --isolated

# Agora automaticamente grava vídeos junto com traces!
```

## Novas opções disponíveis

```bash
# Gravar apenas vídeo (sem trace)
node cli.js --save-video --output-dir=mcp_results --headless --isolated

# Gravar vídeo e trace (combinado)
node cli.js --save-trace --save-video --output-dir=mcp_results --headless --isolated

# Seu comando original - agora SEMPRE grava vídeos quando --save-trace está ativo
node cli.js --no-sandbox --save-trace --viewport-size=1920,1080 --output-dir=mcp_results --headless --isolated
```

## O que mudou

1. **Compatibilidade total**: Seu comando existente continua funcionando exatamente igual
2. **Gravação automática**: Quando você usa `--save-trace`, vídeos são gravados automaticamente
3. **Nova opção**: `--save-video` permite gravar apenas vídeos sem traces
4. **Mesma organização**: Vídeos são salvos no mesmo diretório de saída que os traces

## Estrutura de arquivos de saída

```
mcp_results/
├── traces-1234567890/
│   └── trace.json         # Trace do Playwright
├── videos-1234567890/
│   └── video-1234567890.webm  # Vídeo gravado
└── video-1234567890.webm      # Vídeos individuais das páginas
```

## Variáveis de ambiente

Você também pode controlar via variáveis de ambiente:

```bash
export PLAYWRIGHT_MCP_SAVE_VIDEO=true
export PLAYWRIGHT_MCP_SAVE_TRACE=true
export PLAYWRIGHT_MCP_OUTPUT_DIR=mcp_results

node cli.js --no-sandbox --viewport-size=1920,1080 --headless --isolated
```
