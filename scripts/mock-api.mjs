// Serviço falso da loja, para testar sem tocar em ordens nem no WhatsApp reais.
// Consulta: id = empresa*100 + situação*10 + resposta (empresa 1 = garantia de fábrica).
//   id 999 = não encontrada | código "barato" = total 200 | código "falha" = erro ao aprovar/reprovar
//   código "html" = texto do orçamento com marcação
// Formulário com nome "FALHA" = erro 400.
// Chat: mensagem "FALHA" = 503 | "ERRO" = 500 | "HTML" = resposta com marcação | "LENTO" = sem resposta.
import { createServer } from 'node:http';

const port = Number(process.argv[2] ?? 5055);

const send = (res, status, body) => {
  res.writeHead(status, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
    'Content-Type': 'application/json',
  });
  res.end(body ? JSON.stringify(body) : undefined);
};

createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204);
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  const path = new URL(req.url, 'http://localhost').pathname.replace(/^\/(api\/)?/, '');
  console.log(`\n${req.method} /${path}`);

  if (path === 'v1/whatsapp/site-contact') {
    const form = await new Request('http://x', {
      method: 'POST', headers: { 'content-type': req.headers['content-type'] }, body,
    }).formData();
    for (const [key, value] of form)
      console.log(`  ${key}: ${typeof value === 'string' ? JSON.stringify(value) : `${value.name} (${value.size} bytes)`}`);
    return form.get('name') === 'FALHA' ? send(res, 400, {}) : send(res, 200, { isSuccess: true });
  }

  if (path === 'v1/support-chat') {
    const { message, history } = JSON.parse(body.toString());
    console.log(`  message: ${JSON.stringify(message)}`);
    console.log(`  history: ${JSON.stringify(history)}`);
    if (message === 'LENTO') return;
    if (message === 'FALHA')
      return send(res, 503, {
        data: null,
        isSuccess: false,
        message: 'O atendimento automático está indisponível no momento. Fale com a gente pelo WhatsApp (41) 99274-4920 ou pelo telefone (41) 3292-3047.',
      });
    if (message === 'ERRO') return send(res, 500, { isSuccess: false, message: 'NullReferenceException em Servico.cs' });
    const reply = message === 'HTML'
      ? '<b>negrito</b> <img src=x onerror=alert(1)>'
      : 'Resposta de teste.\nSegunda linha da resposta.';
    return setTimeout(() => send(res, 200, { data: { reply }, isSuccess: true }), 600);
  }

  const query = path.match(/^get-service-order-for-customer\/([^/]+)\/([^/]+)$/);
  if (query) {
    const id = Number(query[1]);
    if (!id || id === 999) return send(res, 404, { data: null, isSuccess: false });
    return send(res, 200, {
      isSuccess: true,
      data: {
        id,
        customerName: 'CLIENTE DE TESTE',
        productType: 1,
        productBrand: 'MARCA TESTE',
        estimateMessage: query[2] === 'html' ? 'Revisão <b>geral</b>' : 'Troca da placa fonte',
        guarantee: '90 DIAS',
        totalAmount: query[2] === 'barato' ? 200 : 350.5,
        status: Math.floor(id / 10) % 10,
        repairStatus: id % 10,
        result: 1,
        enterprise: Math.floor(id / 100) === 1 ? 16 : 1,
      },
    });
  }

  if (/^add-service-order-(approve|reject)-estimate$/.test(path)) {
    console.log(`  ${body.toString()}`);
    const { code } = JSON.parse(body.toString());
    return code === 'falha' ? send(res, 503, {}) : send(res, 200, { isSuccess: true });
  }

  return send(res, 404, {});
}).listen(port, () => console.log(`Serviço falso em http://localhost:${port}/`));
