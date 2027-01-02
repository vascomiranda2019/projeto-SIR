<script>
  import Icon from './Icon.svelte'
  import GeoMap from './GeoMap.svelte'
  import { activityCategories, trailCategories } from './data.js'
  let { kind, trails = [], initialTrail = '', demo = false, onsave, onclose } = $props()
  let busy = $state(false), error = $state('')
  let name = $state(''), description = $state(''), difficulty = $state('facil')
  let trailCategory = $state('caminhada'), otherTrailCategory = $state('')
  let activityCategory = $state('futebol'), otherActivityCategory = $state('')
  let distanceKm = $state(''), durationMinutes = $state('')
  let startName = $state(''), startLat = $state(''), startLng = $state('')
  let endName = $state(''), endLat = $state(''), endLng = $state('')
  let trailId = $state(''), startsAt = $state(''), meetingPoint = $state(''), maxParticipants = $state(12)
  let status = $state('transitavel'), comment = $state('')
  let pickerTarget = $state(''), meetingLocation = $state(null)
  import { onMount } from 'svelte'
  onMount(() => { trailId = initialTrail || '' })
  let selectedActivityTrail = $derived(trails.find(t => t._id === trailId))
  const titles = {trail:'Criar percurso', activity:'Criar atividade', report:'Reportar estado'}
  function coordinate(lat, lng) {
    const latitude = Number(lat), longitude = Number(lng)
    if (lat === '' || lng === '' || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) throw new Error('Indica coordenadas válidas.')
    return {latitude, longitude}
  }
  async function submit(e) {
    e.preventDefault()
    error = ''
    try {
      let payload
      if (kind === 'trail') {
        const start = coordinate(startLat, startLng), end = coordinate(endLat, endLng)
        const category = trailCategory === 'outra' ? otherTrailCategory.trim() : trailCategory
        if (!category) throw new Error('Escreve a categoria do percurso.')
        payload = {name:name.trim(), description:description.trim(), category, difficulty, distanceKm:Number(distanceKm),
          durationMinutes:Number(durationMinutes),
          startLocation:{name:startName.trim(), ...start}, endLocation:{name:endName.trim(), ...end},
          routeCoordinates:[start, end]}
        if (!payload.name || !payload.description || !payload.startLocation.name || !payload.endLocation.name) throw new Error('Preenche os campos de texto obrigatórios.')
      } else if (kind === 'activity') {
        const category = activityCategory === 'outra' ? otherActivityCategory.trim() : activityCategory
        if (!category) throw new Error('Escreve a categoria da atividade.')
        if (!name.trim() || (!selectedActivityTrail && !meetingLocation) || !startsAt || new Date(startsAt).getTime() <= Date.now()) {
          throw new Error('Indica o nome, seleciona um ponto no mapa para uma atividade sem percurso e escolhe uma data futura.')
        }
        const pointName = selectedActivityTrail
          ? ''
          : meetingPoint.trim() || ('Ponto ' + meetingLocation.latitude.toFixed(5) + ', ' + meetingLocation.longitude.toFixed(5))
        payload = {
          trailId: selectedActivityTrail?._id || null,
          category,
          startsAt:new Date(startsAt).toISOString(),
          meetingPoint: selectedActivityTrail ? `Percurso: ${selectedActivityTrail.name}` : pointName,
          maxParticipants:Number(maxParticipants),
          description:[name.trim(), description.trim()].filter(Boolean).join(String.fromCharCode(10))
        }
        if (!selectedActivityTrail) payload.location = meetingLocation
      } else {
        if (!trailId) throw new Error('Escolhe um percurso.')
        payload = {status, comment:comment.trim()}
      }
      busy = true
      await onsave(kind, payload, name.trim())
      onclose()
    } catch (e) { error = e.message || 'Não foi possível guardar.' }
    finally { busy = false }
  }
  function choosePoint(point) {
    const lat = point.latitude.toFixed(5), lng = point.longitude.toFixed(5)
    if (pickerTarget === 'start') {
      startLat = lat; startLng = lng
      if (!startName.trim()) startName = 'Ponto ' + lat + ', ' + lng
    } else if (pickerTarget === 'end') {
      endLat = lat; endLng = lng
      if (!endName.trim()) endName = 'Ponto ' + lat + ', ' + lng
    } else {
      meetingLocation = {latitude:point.latitude, longitude:point.longitude}
      if (!meetingPoint.trim()) meetingPoint = 'Ponto ' + lat + ', ' + lng
    }
    pickerTarget = ''
  }
</script>
<div class="overlay modal-overlay" role="presentation" onclick={e => { if (e.target === e.currentTarget && !busy) onclose() }}>
  <div class="create-panel form-panel" role="dialog" aria-modal="true" aria-label={titles[kind]}>
    <div class="alert-head"><h2>{titles[kind]}</h2><button class="icon-button" aria-label="Fechar" disabled={busy} onclick={onclose}><Icon name="close"/></button></div>
    <p>{demo ? 'Os dados ficam guardados neste navegador.' : 'Os dados serão enviados para a API do projeto.'}</p>
    <form class="create-form" onsubmit={submit}>
      {#if kind === 'trail'}
        <label>Nome do percurso<input bind:value={name} maxlength="100" required/></label>
        <label>Descrição<textarea bind:value={description} maxlength="2000" required></textarea></label>
        <label>Categoria<select bind:value={trailCategory}>{#each trailCategories as category}<option value={category.id}>{category.label}</option>{/each}</select></label>
        {#if trailCategory === 'outra'}<label>Escreve a categoria<input bind:value={otherTrailCategory} maxlength="50" required/></label>{/if}
        <div class="form-grid">
          <label>Dificuldade<select bind:value={difficulty}><option value="facil">Fácil</option><option value="moderado">Moderado</option><option value="dificil">Difícil</option></select></label>
          <label>Distância (km)<input type="number" step="any" min="0.01" max="10000" bind:value={distanceKm} required/></label>
          <label>Duração (min)<input type="number" min="1" max="100000" bind:value={durationMinutes} required/></label>
        </div>
        <fieldset><legend>Partida</legend>
          <label>Local<input bind:value={startName} maxlength="100" required/></label>
          <button type="button" class="secondary map-pick-button" onclick={() => pickerTarget = 'start'}><Icon name="pin" size={16}/> Escolher partida no mapa</button>
          {#if startLat && startLng}<small class="picked-coords">Coordenadas · {Number(startLat).toFixed(5)}, {Number(startLng).toFixed(5)}</small>{/if}
        </fieldset>
        <fieldset><legend>Chegada</legend>
          <label>Local<input bind:value={endName} maxlength="100" required/></label>
          <button type="button" class="secondary map-pick-button" onclick={() => pickerTarget = 'end'}><Icon name="pin" size={16}/> Escolher chegada no mapa</button>
          {#if endLat && endLng}<small class="picked-coords">Coordenadas · {Number(endLat).toFixed(5)}, {Number(endLng).toFixed(5)}</small>{/if}
        </fieldset>
      {:else}
        {#if kind === 'report'}
          <label>Percurso<select bind:value={trailId} required disabled={!trails.length}>{#each trails as t}<option value={t._id}>{t.name}</option>{/each}</select></label>
        {:else}
          <label>Percurso (opcional)<select bind:value={trailId} onchange={() => { meetingLocation = null; meetingPoint = '' }}><option value="">Sem percurso associado</option>{#each trails as t}<option value={t._id}>{t.name}</option>{/each}</select></label>
        {/if}
        {#if kind === 'activity'}
          <label>Categoria<select bind:value={activityCategory}>{#each activityCategories as category}<option value={category.id}>{category.label}</option>{/each}</select></label>
          {#if activityCategory === 'outra'}<label>Escreve a categoria<input bind:value={otherActivityCategory} maxlength="50" required/></label>{/if}
          <label>Nome da atividade<input bind:value={name} maxlength="100" required/></label>
          <label>Data e hora<input type="datetime-local" bind:value={startsAt} required/></label>
          {#if selectedActivityTrail}
            <p class="picked-coords">Associada ao percurso “{selectedActivityTrail.name}”. A localização é a do percurso.</p>
          {:else}
            <label>Nome do local (opcional)<input bind:value={meetingPoint} maxlength="150" placeholder="O nome do local, se souberes"/></label>
            <button type="button" class="secondary map-pick-button" onclick={() => pickerTarget = 'activity'}><Icon name="pin" size={16}/> {meetingLocation ? 'Alterar ponto no mapa' : 'Selecionar ponto no mapa'}</button>
            {#if meetingLocation}<small class="picked-coords">Local selecionado · {meetingLocation.latitude.toFixed(5)}, {meetingLocation.longitude.toFixed(5)}</small>{/if}
          {/if}
          <label>Máximo de participantes<input type="number" min="1" max="1000" bind:value={maxParticipants} required/></label>
          <label>Descrição (opcional)<textarea bind:value={description} maxlength="1800"></textarea></label>
        {:else}
          <label>Estado<select bind:value={status}><option value="transitavel">Transitável</option><option value="cuidado">Com cuidado</option><option value="intransitavel">Intransitável</option></select></label>
          <label>Comentário (opcional)<textarea bind:value={comment} maxlength="500"></textarea></label>
        {/if}
      {/if}
      {#if error}<p class="form-error" role="alert">{error}</p>{/if}
      <div class="button-row"><button type="button" class="secondary" disabled={busy} onclick={onclose}>Voltar</button><button class="primary" disabled={busy || (kind === 'report' && !trails.length)}>{busy ? 'A guardar...' : 'Guardar'}</button></div>
    </form>
  </div>
</div>
{#if pickerTarget}
  <div class="overlay map-picker-overlay" role="presentation">
    <div class="map-picker-panel" role="dialog" aria-modal="true" aria-label="Selecionar local no mapa">
      <div class="alert-head"><div><h2>Selecionar local</h2><small>Clica no ponto pretendido. Arrasta o mapa para navegar.</small></div><button class="icon-button" aria-label="Fechar mapa" onclick={() => pickerTarget = ''}><Icon name="close"/></button></div>
      <div class="map-picker"><GeoMap {trails} pickMode onpick={choosePoint}/></div>
      <div class="button-row"><button type="button" class="secondary" onclick={() => pickerTarget = ''}>Voltar ao formulário</button></div>
    </div>
  </div>
{/if}
