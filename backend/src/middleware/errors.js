// Erros da API: classe HttpError, resposta 404 e tratamento central de erros.

// Permite usar async/await nas rotas sem try/catch em cada uma
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Erro com código HTTP: throw new HttpError(404, 'Mensagem') gera a resposta { error: 'Mensagem' } com esse código
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Resposta para rotas da API que não existem
export function notFound(req, res) {
  res.status(404).json({ error: 'Rota não encontrada.' });
}

// Tratamento central de erros: todas as respostas de erro da API têm o formato { error: 'mensagem' }.
// Os erros inesperados ficam no registo do servidor e o cliente só recebe uma mensagem genérica.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  // Erros do leitor de JSON do Express: não mostrar a mensagem interna
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'O corpo do pedido não é JSON válido.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'O pedido é demasiado grande.' });
  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ error: `Dados inválidos: ${first.path}` });
  }
  if (err.name === 'CastError') return res.status(400).json({ error: 'Identificador inválido.' });
  // Índice único violado (por exemplo, dois registos com o mesmo email ao mesmo tempo)
  if (err.code === 11000) return res.status(409).json({ error: 'Já existe um registo com estes dados.' });
  // Outros erros de pedido (4xx) vindos do Express ou de bibliotecas
  if (Number.isInteger(err.status) && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: 'Pedido inválido.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor.' });
}
