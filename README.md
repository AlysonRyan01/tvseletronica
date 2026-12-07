# Site TVS Eletrônica

Dois projetos publicados juntos no mesmo domínio (Azure Static Web Apps).

| Pasta | O que é | Endereços |
|-------|---------|-----------|
| `home/` | HTML, CSS e JavaScript puro, sem compilação | `/` |
| `pages/` | React + TypeScript, um HTML pronto por página | `/contato`, `/orcamento`, `/consultar`, `/atendimento` |

`home/css/style.css`, `home/img/` e `home/fonts/` são usados pelos dois projetos.

## Visual

- Cores, letras e tamanhos são variáveis no começo de `home/css/style.css`.
- Letra única, servida pelo próprio site: DM Sans, em títulos e textos (licença OFL em `home/fonts/`).
- Telefone, WhatsApp, e-mail, endereço e horários ficam em `pages/src/domain/store.ts`. A home é
  HTML escrito à mão: ao mudar um dado, mude também `home/index.html` (texto, rodapé e dados para
  buscadores). `npm run build` falha se telefone, WhatsApp, e-mail ou horários divergirem.
- Avaliações e perguntas frequentes são HTML fixo em `home/index.html`.

> O link `/consultar?id=...&code=...` é enviado por WhatsApp e impresso no QR Code dos PDFs.
> Não mude esse endereço.

A antiga página `/consultar-os` foi removida e redireciona para `/contato`.

## Comandos

Requer Node.js 22.

```powershell
npm ci --prefix pages   # instalar
npm test                # tipos e testes
npm run build           # monta dist/
npm run preview         # http://localhost:4173, com as rotas do Azure
```

## Testar sem afetar clientes

```powershell
node scripts/mock-api.mjs                        # terminal 1
$env:VITE_API_BASE = 'http://localhost:5055/'    # terminal 2
npm run build
npm run preview
```

Exemplo: `http://localhost:4173/consultar?id=24&code=a` (aguardando resposta). O número codifica a
ordem: `empresa*100 + situação*10 + resposta`. Depois, rode `Remove-Item Env:VITE_API_BASE` e
compile de novo.

No chat de `/atendimento`, o serviço falso responde a qualquer mensagem; `FALHA`, `ERRO`, `HTML` e
`LENTO` simulam os casos de erro. A chamada real usa a rota `v1/support-chat` do `TVS-App-v2`,
que precisa estar publicada com a chave configurada antes de este site ir ao ar.

O formulário da **home** (`home/js/api.js`) sempre usa o serviço real: não envie durante testes.

## Publicação

Automática a cada push na `master`: o GitHub Actions testa, compila e publica `dist/`.
