<script>
  import Icon from './Icon.svelte'
  import GeoMap from './GeoMap.svelte'
  let { kind, trails = [], initialTrail = '', demo = false, onsave, onclose } = $props()
  let busy = $state(false), error = $state('')
  let name = $state(''), description = $state(''), difficulty = $state('facil')
  let distanceKm = $state(''), durationMinutes = $state(''), elevationGainM = $state(0)
  let startName = $state(''), startLat = $state(''), startLng = $state('')
  let endName = $state(''), endLat = $state(''), endLng = $state(''), points = $state('')
  let trailId = $state(''), startsAt = $state(''), meetingPoint = $state(''), maxParticipants = $state(12)
  let status = $state('transitavel'), comment = $state('')
  let pickerTarget = $state(''), meetingLocation = $state(null)
  import { onMount } from 'svelte'
  onMount(() => { trailId = initialTrail || '' })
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
        const intermediate = points.trim() ? points.trim().split(/\n/).filter(line => line.trim()).map(line => {
          const pair = line.split(',').map(s => s.trim())
          if (pair.length !== 2) throw new Error('Usa latitude, longitude em cada linha.')
          return coordinate(pair[0], pair[1])
        }) : []
        if (intermediate.length > 1998) throw new Error('O percurso aceita até 2000 pontos.')
        payload = {name:name.trim(), description:description.trim(), difficulty, distanceKm:Number(distanceKm),
          durationMinutes:Number(durationMinutes), elevationGainM:Number(elevationGainM),
          startLocation:{name:startName.trim(), ...start}, endLocation:{name:endName.trim(), ...end},
          routeCoordinates:[start, ...intermediate, end]}
        if (!payload.name || !payload.description || !payload.startLocation.name || !payload.endLocation.name) throw new Error('Preenche os campos de texto obrigatórios.')
      } else if (kind === 'activity') {
        if (!name.trim() || !meetingLocation || !startsAt || new Date(startsAt).getTime() <= Date.now()) throw new Error('Indica o nome, ponto no mapa e uma data futura.')
        const pointName = meetingPoint.trim() || ('Ponto ' + meetingLocation.latitude.toFixed(5) + ', ' + meetingLocation.longitude.toFixed(5))
        payload = {trailId:trailId || null, startsAt:new Date(startsAt).toISOString(), meetingPoint:pointName,
          location:meetingLocation, maxParticipants:Number(maxParticipants), description:[name.trim(), description.trim()].filter(Boolean).join(String.fromCharCode(10))}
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
        <div class="form-grid">
          <label>Dificuldade<select bind:value={difficulty}><option value="facil">Fácil</option><option value="moderado">Moderado</option><option value="dificil">Difícil</option></select></label>
          <label>Distância (km)<input type="number" step="any" min="0.01" max="10000" bind:value={distanceKm} required/></label>
          <label>Duração (min)<input type="number" min="1" max="100000" bind:value={durationMinutes} required/></label>
          <label>Desnível (m)<input type="number" step="any" min="0" max="100000" bind:value={elevationGainM} required/></label>
        </div>
        <fieldset><legend>Partida</legend>
          <label>Local<input bind:value={startName} maxlength="100" required/></label>
          <button type="button" class="secondary map-pick-button" onclick={() => pickerTarget = 'start'}><Icon name="pin" size={16}/> Escolher partida no mapa</button>
          <div class="form-grid"><label>Latitude<input type="number" step="any" min="-90" max="90" bind:value={startLat} required/></label><label>Longitude<input type="number" step="any" min="-180" max="180" bind:value={startLng} required/></label></div>
        </fieldset>
        <fieldset><legend>Chegada</legend>
          <label>Local<input bind:value={endName} maxlength="100" required/></label>
          <button type="button" class="secondary map-pick-button" onclick={() => pickerTarget = 'end'}><Icon name="pin" size={16}/> Escolher chegada no mapa</button>
          <div class="form-grid"><label>Latitude<input type="number" step="any" min="-90" max="90" bind:value={endLat} required/></label><label>Longitude<input type="number" step="any" min="-180" max="180" bind:value={endLng} required/></label></div>
        </fieldset>
        <label>Pontos intermédios (opcional)<textarea bind:value={points} placeholder="Uma linha por ponto: 41.69, -8.83"></textarea></label>
      {:else}
        {#if kind === 'report'}
          <label>Percurso<select bind:value={trailId} required disabled={!trails.length}>{#each trails as t}<option value={t._id}>{t.name}</option>{/each}</select></label>
        {:else}
          <label>Percurso (opcional)<select bind:value={trailId}><option value="">Sem percurso associado</option>{#each trails as t}<option value={t._id}>{t.name}</option>{/each}</select></label>
        {/if}
        {#if kind === 'activity'}
          <label>Nome da atividade<input bind:value={name} maxlength="100" required/></label>
          <label>Data e hora<input type="datetime-local" bind:value={startsAt} required/></label>
          <label>Nome do local (opcional)<input bind:value={meetingPoint} maxlength="150" placeholder="O nome do local, se souberes"/></label>
          <button type="button" class="secondary map-pick-button" onclick={() => pickerTarget = 'activity'}><Icon name="pin" size={16}/> {meetingLocation ? 'Alterar ponto no mapa' : 'Selecionar ponto no mapa'}</button>
          {#if meetingLocation}<small class="picked-coords">Local selecionado · {meetingLocation.latitude.toFixed(5)}, {meetingLocation.longitude.toFixed(5)}</small>{/if}
          <label>Máximo de participantes<input type="number" min="1" max="1000" bind:value={maxParticipants} required/></label>
          <label>Descrição (opcional)<textarea bind:value={description} maxlength="1800"></textarea></label>
        {:else}
          <label>Estado<select bind:value={status}><option value="transitavel">Transitável</option><option value="cuidado">Com cuidado</option><option value="intransitavel">Intransitável</option></select></label>
          <label>Comentário (opcional)<textarea bind:value={comment} maxlength="500"></textarea></label>
        {/if}
      {/if}
      {#if error}<p class="form-error" role="alert">{error}</p>{/if}
      <div class="button-row"><button type="button" class="secondary" disabled={busy} onclick={onclose}>Voltar</button><button class="primary" disabled={busy || (kind !== 'trail' && !trails.length)}>{busy ? 'A guardar...' : 'Guardar'}</button></div>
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
