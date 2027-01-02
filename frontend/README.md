# VianaUnbound · Frontend

Protótipo de computador em Svelte 5 e Vite, inspirado nos mockups do projeto.

## Executar

Na pasta `frontend`, com Node.js instalado:

```powershell
npm.cmd install
npm.cmd run dev
```

Abre o endereço apresentado pelo Vite. Por omissão, o Vite encaminha os pedidos `/api` para `https://vianaunbound.onrender.com`. Para utilizar o backend local, define `VIANA_API_TARGET` no terminal antes de iniciar o Vite.

O backend precisa de uma instância MongoDB disponível. Sem ligação à API, o frontend apresenta o modo **Demonstração** com dados locais. Quando a API responde, passa a usar os dados reais. Após uma perda de ligação, os últimos dados recebidos permanecem visíveis.

## Funcionalidades

- Mapa com marcadores, percursos, deslocação e zoom. A vista geográfica utiliza mosaicos do OpenStreetMap e precisa de acesso à Internet. Existe também uma vista esquemática de demonstração.
- Pesquisa, filtros, ordenação e detalhes dos percursos.
- Categorias de percurso (corrida, caminhada, ciclismo, escalada e outra) com filtros no mapa.
- Meteorologia consultada na API para o local de partida.
- Listagem e detalhes de atividades e relatos da comunidade.
- Alertas de alterações detetadas por consultas periódicas à API.
- Percursos guardados neste navegador.
- Em demonstração, criação e cancelamento de atividades locais, inscrição e conversa local.
- Formulários de criação de percursos e atividades e de relato de estado. Categorias personalizadas são guardadas apenas no respetivo registo, não como opções globais.
- Seleção de partida, chegada e local da atividade no mapa.
- Conversa de grupo em tempo real nas atividades, para participantes com sessão iniciada.

Os formulários de criação e relato enviam dados para a API quando ligada. A criação e a conversa utilizam a sessão do frontend. Atividades associadas a um percurso usam a localização desse percurso; atividades sem percurso selecionam um ponto próprio no mapa. As categorias personalizadas ficam no respetivo registo e têm de ser escritas novamente por outros utilizadores.

O cancelamento pede um motivo obrigatório. O endpoint `POST /api/activities/:id/cancel` recebe `{ "reason": "..." }` e devolve a atividade com `cancellationReason`. O motivo tem até 500 caracteres.

## Compilar

```powershell
npm.cmd run build
npm.cmd run preview
```

A compilação é gerada em `dist/`. A adaptação específica a telemóvel fica para uma próxima etapa.
