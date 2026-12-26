<script>
  import { onMount } from 'svelte'
  import { io } from 'socket.io-client'
  import Icon from './Icon.svelte'
  let { activityId, token, participant = false, currentUserId = '', demo = false, demoMessages = [], onsendDemo = () => {} } = $props()
  let messages = $state([]), status = $state('connecting'), error = $state(''), online = $state(0), text = $state('')
  let socket
  let displayed = $derived(demo ? demoMessages.map((content, index) => ({id:String(index), content, sender:'Visitante'})) : messages)
  function add(item) {
    if (!item?.id || messages.some(message => message.id === item.id)) return
    messages = [...messages, item]
  }
  async function send(e) {
    e.preventDefault()
    const content = text.trim()
    if (!content) return
    if (demo) {
      onsendDemo(content)
      text = ''
      return
    }
    if (!socket?.connected) { error = 'A conversa ainda não está ligada.'; return }
    socket.emit('chat:send', {activityId, content}, result => {
      if (!result?.ok) { error = result?.error || 'Não foi possível enviar a mensagem.'; return }
      add(result.message); text = ''; error = ''
    })
  }
  async function history() {
    try {
      const response = await fetch('/api/activities/' + encodeURIComponent(activityId) + '/messages', {
        headers: {Authorization:'Bearer ' + token}
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'Não foi possível carregar a conversa.')
      for (const item of data.messages || []) add(item)
    } catch (e) { error = e.message }
  }
  onMount(() => {
    if (demo) { status = participant ? 'demo' : 'unavailable'; return }
    if (!token || !participant) { status = 'unavailable'; return }
    socket = io({auth:{token}, transports:['websocket','polling'], tryAllTransports:true, reconnection:true, reconnectionAttempts:5})
    socket.on('connect', () => {
      status = 'online'; error = ''
      socket.emit('activity:watch', {activityId}, result => {
        if (!result?.ok) { status = 'unavailable'; error = result?.error || 'Sem acesso à conversa.'; return }
        online = result.count || 0
      })
      history()
    })
    socket.on('disconnect', () => { status = 'offline' })
    socket.on('connect_error', e => {
      status = 'offline'
      error = e.message === 'xhr poll error'
        ? 'A ligação em tempo real falhou. Atualiza a página e tenta novamente.'
        : e.message || 'Não foi possível ligar à conversa.'
    })
    socket.on('chat:message', item => add(item))
    socket.on('chat:online', data => { if (data.activityId === activityId) online = data.count })
    return () => {
      if (socket?.connected) socket.emit('activity:unwatch', {activityId})
      socket?.disconnect()
    }
  })
</script>
<section class="panel activity-chat">
  <div class="chat-heading"><h2>Conversa do grupo</h2>
    <span class={['chat-status', {connected:status === 'online'}]}><i></i>{demo ? 'Demonstração' : status === 'online' ? online + ' online' : status === 'connecting' ? 'A ligar...' : status === 'offline' ? 'Sem ligação' : 'Indisponível'}</span>
  </div>
  {#if status === 'unavailable'}
    <p>{participant ? 'A conversa ainda não está ligada.' : 'Inscreve-te na atividade para participar na conversa.'}</p>
  {:else}
    <div class="chat-messages" aria-live="polite">
      {#each displayed as item (item.id)}
        <div class={['chat-message', {mine:demo ? item.sender === 'visitante' : item.sender?.id === currentUserId}]}>
          <strong>{demo ? item.sender || 'Visitante' : item.sender?.name || 'Participante'}</strong>
          <p>{item.content}</p>
          {#if item.createdAt}<small>{new Intl.DateTimeFormat('pt-PT',{hour:'2-digit',minute:'2-digit'}).format(new Date(item.createdAt))}</small>{/if}
        </div>
      {:else}
        <p class="chat-empty">Ainda não há mensagens. Começa a conversa.</p>
      {/each}
    </div>
    {#if error}<p class="form-error chat-error" role="status">{error}</p>{/if}
    {#if participant || demo}
      <form class="message-form" onsubmit={send}>
        <input aria-label="Mensagem" placeholder="Escreve uma mensagem..." bind:value={text} maxlength="2000" required disabled={!demo && status !== 'online'}/>
        <button class="primary" disabled={!text.trim() || (!demo && status !== 'online')}><Icon name="arrow" size={17}/> Enviar</button>
      </form>
    {/if}
  {/if}
</section>
