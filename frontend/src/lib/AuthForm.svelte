<script>
  import Icon from './Icon.svelte'
  let { onlogin, onclose } = $props()
  let register = $state(false), busy = $state(false), error = $state('')
  let name = $state(''), email = $state(''), password = $state('')

  async function submit(e) {
    e.preventDefault()
    error = ''; busy = true
    try {
      const response = await fetch('/api/auth/' + (register ? 'register' : 'login'), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(register ? {name, email, password} : {email, password})
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || !data.token) throw new Error(data.error || 'Não foi possível iniciar sessão.')
      onlogin({token: data.token, user: data.user})
    } catch (e) {
      error = e instanceof TypeError ? 'Sem ligação à API.' : e.message
    } finally { busy = false }
  }
</script>

<div class="overlay modal-overlay" role="presentation" onclick={e => { if (e.target === e.currentTarget && !busy) onclose() }}>
  <div class="create-panel" role="dialog" aria-modal="true" aria-label={register ? 'Criar conta' : 'Entrar'}>
    <div class="alert-head"><h2>{register ? 'Criar conta' : 'Entrar'}</h2><button class="icon-button" aria-label="Fechar" disabled={busy} onclick={onclose}><Icon name="close"/></button></div>
    <form class="create-form" onsubmit={submit}>
      {#if register}
        <label>Nome<input bind:value={name} maxlength="60" autocomplete="name" required/></label>
      {/if}
      <label>Email<input type="email" bind:value={email} maxlength="254" autocomplete="email" required/></label>
      <label>Palavra-passe<input type="password" bind:value={password} minlength={register ? 6 : undefined} autocomplete={register ? 'new-password' : 'current-password'} required/></label>
      {#if error}<p class="form-error" role="alert">{error}</p>{/if}
      <div class="button-row">
        <button type="button" class="secondary" disabled={busy} onclick={() => { register = !register; error = '' }}>{register ? 'Já tenho conta' : 'Criar conta nova'}</button>
        <button class="primary" disabled={busy}>{busy ? 'A enviar...' : register ? 'Registar' : 'Entrar'}</button>
      </div>
    </form>
  </div>
</div>
