<script>
  import { onMount } from 'svelte'
  import Icon from './lib/Icon.svelte'
  import SchematicMap from './lib/Map.svelte'
  import GeoMap from './lib/GeoMap.svelte'
  import DataForm from './lib/DataForm.svelte'
  import ActivityChat from './lib/ActivityChat.svelte'
  import AuthForm from './lib/AuthForm.svelte'
  import { loadSession, storeSession, clearSession } from './lib/session.js'
  import { demoTrails, demoActivities, trailCategories, typeInfo, difficultyLabel, trailType, trailCategoryLabel, activityCategoryLabel, trailStatus, statusClass, formatDate, duration } from './lib/data.js'

  const nav = [{id:'mapa',label:'Mapa',icon:'map'}, {id:'percursos',label:'Percursos',icon:'route'}, {id:'atividades',label:'Atividades',icon:'calendar'}, {id:'comunidade',label:'Comunidade',icon:'users'}]
  const filters = [{id:'all',label:'Tudo'}, ...trailCategories.map(category => ({id:category.id, label:category.label, icon:category.icon}))]
  let page = $state('mapa'), query = $state(''), filter = $state('all'), easy = $state(false), sort = $state('default')
  let trails = $state([]), activities = $state([]), mode = $state('loading'), selectedId = $state(''), detailId = $state('')
  let alertsOpen = $state(false), savedOnly = $state(false), saved = $state([]), weather = $state(null), weatherError = $state(false)
  let activityId = $state(''), mapRef = $state(), refreshed = $state(''), loading = $state(false)
  let detailWeather = $state(null)
  let notifications = $state([]), unread = $state(0), lastSnapshot = null
  let formKind = $state(''), formTrail = $state(''), demoJoined = $state([]), demoCreated = $state([]), demoMessages = $state({}), message = $state('')
  let activityFilter = $state('upcoming')
  let demoTrailData = $state(demoTrails)
  let cancelId = $state(''), cancelReason = $state(''), cancelError = $state('')
  let mapView = $state('auto')
  let session = $state(null), authOpen = $state(false), pendingForm = null
  let geographic = $derived(mapView === 'geo' || (mapView === 'auto' && (mode === 'live' || mode === 'stale')))
  let selected = $derived(trails.find(t => t._id === selectedId))
  let detail = $derived(trails.find(t => t._id === detailId))
  let activity = $derived(activities.find(a => a._id === activityId))
  let filtered = $derived.by(() => {
    const needle = query.trim().toLocaleLowerCase('pt-PT')
    let result = trails.filter(t => (filter === 'all' || trailType(t) === filter) && (!easy || t.difficulty === 'facil') && (!savedOnly || saved.includes(t._id)) && (!needle || (t.name + ' ' + (t.description || '') + ' ' + trailCategoryLabel(t)).toLocaleLowerCase('pt-PT').includes(needle)))
    if (sort === 'name') result = [...result].sort((a,b) => a.name.localeCompare(b.name, 'pt'))
    if (sort === 'distance') result = [...result].sort((a,b) => a.distanceKm - b.distanceKm)
    return result
  })
  let reports = $derived(trails.flatMap(t => (t.reports || []).map(r => ({...r, trail:t}))).sort((a,b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)))
  const activityState = a => a.status === 'cancelled' ? 'cancelled' : new Date(a.startsAt).getTime() <= Date.now() ? 'past' : 'upcoming'
  let visibleActivities = $derived(activities.filter(a => activityFilter === 'all' || activityState(a) === activityFilter))
  $effect(() => {
    if (filtered.length && !filtered.some(t => t._id === selectedId)) selectedId = filtered[0]._id
  })

  function recordChanges(nextTrails, nextActivities) {
    const snapshot = new Map()
    const changes = []
    for (const t of nextTrails) {
      const key = 'trail:' + t._id
      const value = JSON.stringify(t.reports || [])
      snapshot.set(key, value)
      if (lastSnapshot?.has(key) && lastSnapshot.get(key) !== value) changes.push({kind:'trail', id:t._id, title:t.name, text:'Estado do percurso atualizado'})
    }
    for (const a of nextActivities) {
      const key = 'activity:' + a._id
      snapshot.set(key, a.status)
      if (lastSnapshot && ((!lastSnapshot.has(key)) || (lastSnapshot.get(key) !== a.status && a.status === 'cancelled'))) {
        changes.push({kind:'activity', id:a._id, title:activityName(a), text:a.status === 'cancelled' ? 'Atividade cancelada' : 'Nova atividade'})
      }
    }
    if (!lastSnapshot) {
      notifications = nextActivities.filter(a => a.status === 'cancelled').map(a => ({kind:'activity', id:a._id, title:activityName(a), text:'Atividade cancelada'}))
      unread = notifications.length
    } else if (changes.length) {
      notifications = [...changes, ...notifications].slice(0, 30)
      unread += changes.length
    }
    lastSnapshot = snapshot
  }

  async function get(path) {
    const response = await fetch('/api' + path, { signal: AbortSignal.timeout(6000) })
    if (!response.ok) throw new Error('API indisponível')
    return response.json()
  }
  async function getWeather(latitude = 41.6934, longitude = -8.8329) {
    const url = new URL('https://api.open-meteo.com/v1/forecast')
    url.searchParams.set('latitude', String(latitude))
    url.searchParams.set('longitude', String(longitude))
    url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset')
    url.searchParams.set('temperature_unit', 'celsius')
    url.searchParams.set('wind_speed_unit', 'kmh')
    url.searchParams.set('timezone', 'auto')
    url.searchParams.set('forecast_days', '1')
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) })
    if (!response.ok) throw new Error('Serviço meteorológico indisponível')
    const data = await response.json()
    const daily = data?.daily
    if (!Array.isArray(daily?.time) || !daily.time.length) throw new Error('Previsão meteorológica inválida')
    const value = (key, nullable = false) => {
      const result = daily[key]?.[0]
      if (nullable && result === null) return null
      if (typeof result !== 'number' || !Number.isFinite(result)) throw new Error('Previsão meteorológica inválida')
      return result
    }
    return {
      date: daily.time[0],
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: data.timezone,
      weatherCode: value('weather_code'),
      temperatureMaxC: value('temperature_2m_max'),
      temperatureMinC: value('temperature_2m_min'),
      precipitationProbabilityMaxPercent: value('precipitation_probability_max', true),
      windSpeedMaxKmh: value('wind_speed_10m_max'),
      sunrise: daily.sunrise?.[0],
      sunset: daily.sunset?.[0]
    }
  }
  async function load() {
    if (loading) return
    loading = true
    try {
      const [t,a] = await Promise.all([get('/trails'), get('/activities')])
      if (!Array.isArray(t.trails) || !Array.isArray(a.activities)) throw new Error('Resposta inválida')
      if (mode === 'demo') lastSnapshot = null
      recordChanges(t.trails, a.activities)
      trails = t.trails; activities = a.activities; mode = 'live'
      refreshed = new Intl.DateTimeFormat('pt-PT', {hour:'2-digit', minute:'2-digit'}).format(new Date())
    } catch {
      if (mode !== 'live' && mode !== 'stale') {
        if (mode !== 'demo') recordChanges(demoTrails, demoActivities)
        trails = demoTrailData; activities = [...demoActivities, ...demoCreated]; mode = 'demo'
      }
      else mode = 'stale'
    } finally {
      if (!trails.some(t => t._id === selectedId)) selectedId = trails[0]?._id || ''
      loading = false
    }
  }
  async function loadWeather() {
    try { weather = await getWeather(); weatherError = false }
    catch { weatherError = true }
  }
  $effect(() => {
    const location = detail?.startLocation
    detailWeather = null
    if (!location || mode === 'demo') return
    let active = true
    getWeather(location.latitude, location.longitude)
      .then(data => { if (active) detailWeather = data })
      .catch(() => {})
    return () => { active = false }
  })
  onMount(() => {
    try { saved = JSON.parse(localStorage.getItem('viana-saved') || '[]') } catch { saved = [] }
    try {
      const local = JSON.parse(localStorage.getItem('viana-demo') || '{}')
      demoJoined = local.joined || []; demoCreated = local.created || []; demoMessages = local.messages || {}
      if (Array.isArray(local.trails)) demoTrailData = local.trails
    } catch {}
    session = loadSession(); checkSession()
    load(); loadWeather()
    const timer = setInterval(load, 30000)
    return () => clearInterval(timer)
  })
  function navigate(id) {
    page = id; detailId = ''; activityId = ''; alertsOpen = false
    savedOnly = false; query = ''; filter = 'all'; easy = false
  }
  function select(id, focus = false) {
    selectedId = id
    if (focus) mapRef?.focusTrail(trails.find(t => t._id === id))
  }
  function openTrail(id) { page = 'percursos'; detailId = id; activityId = ''; alertsOpen = false }
  function openActivity(id) { page = 'atividades'; activityId = id; detailId = ''; alertsOpen = false; message = ''; actionError = '' }
  function toggleAlerts() { alertsOpen = !alertsOpen; if (alertsOpen) unread = 0 }
  function persistDemo() {
    try { localStorage.setItem('viana-demo', JSON.stringify({joined:demoJoined, created:demoCreated, messages:demoMessages, trails:demoTrailData})) } catch {}
  }
  function login(next) {
    storeSession(next); session = next; authOpen = false
    if (pendingForm) { openForm(...pendingForm); pendingForm = null }
  }
  function logout() {
    clearSession(); session = null
    if (page === 'atividades' && activityId) navigate('mapa')
  }
  function closeAuth() { authOpen = false; pendingForm = null }
  // Confirma que o token guardado ainda é válido
  async function checkSession() {
    if (!session) return
    const token = session.token
    try {
      const response = await fetch('/api/auth/me', {headers:{Authorization:'Bearer ' + token}})
      if (response.status === 401 && session?.token === token) logout()
    } catch {}
  }
  function openForm(kind, id = '') {
    if (mode !== 'demo' && !session) { pendingForm = [kind, id]; authOpen = true; return }
    formTrail = id || (kind === 'activity' || kind === 'trail' ? '' : selectedId || trails[0]?._id || '')
    formKind = kind
  }
  async function saveForm(kind, payload, title) {
    if (mode === 'demo') {
      if (kind === 'trail') {
        const t = {...payload, _id:'local-trail-' + Date.now(), reports:[]}
        demoTrailData = [...demoTrailData, t]; trails = demoTrailData; openTrail(t._id)
      } else if (kind === 'activity') {
        const a = {...payload, _id:'local-' + Date.now(), title, trail:payload.trailId, participants:['visitante'], organizerName:'Visitante', status:'scheduled'}
        demoCreated = [...demoCreated, a]; activities = [...demoActivities, ...demoCreated]
        demoJoined = [...demoJoined, a._id]; openActivity(a._id)
      } else {
        demoTrailData = demoTrailData.map(t => t._id === formTrail ? {...t, reports:[...(t.reports || []), {...payload, createdAt:new Date().toISOString()}]} : t)
        trails = demoTrailData
      }
      persistDemo()
      return
    }
    if (mode !== 'live') throw new Error('A API está indisponível. Tenta novamente mais tarde.')
    const path = kind === 'trail' ? '/trails' : kind === 'activity' ? '/activities' : '/trails/' + encodeURIComponent(formTrail) + '/reports'
    const response = await fetch('/api' + path, {method:'POST', headers:{'Content-Type':'application/json', ...(session && {Authorization:'Bearer ' + session.token})}, body:JSON.stringify(payload)})
    if (response.status === 401) {
      // O formulário fica aberto por baixo, para não se perder o que foi escrito
      logout(); authOpen = true
      throw new Error('Inicia sessão e volta a carregar em Guardar.')
    }
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || 'Não foi possível guardar os dados.')
    if (data.trail) {
      trails = [...trails.filter(t => t._id !== data.trail._id), data.trail]
      if (kind === 'trail') openTrail(data.trail._id)
    }
    if (data.activity) {
      activities = [...activities.filter(a => a._id !== data.activity._id), data.activity]
      openActivity(data.activity._id)
    }
    await load()
  }
  function toggleJoin(a) {
    if (mode !== 'demo' || a.status !== 'scheduled') return
    demoJoined = demoJoined.includes(a._id) ? demoJoined.filter(id => id !== a._id) : [...demoJoined,a._id]
    persistDemo()
  }
  let acting = $state(false), actionError = $state('')
  const sessionUserId = $derived(String(session?.user?.id || session?.user?._id || ''))
  const joined = a => !!sessionUserId && (a.participants || []).some(person => String(typeof person === 'object' ? person?._id : person) === sessionUserId)
  const upcoming = a => a.status === 'scheduled' && new Date(a.startsAt).getTime() > Date.now()
  // Ações de participante na API: join, leave e cancel
  async function activityAction(id, action, body) {
    const response = await fetch('/api/activities/' + encodeURIComponent(id) + '/' + action, {method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + session?.token}, body:JSON.stringify(body || {})})
    if (response.status === 401) { logout(); authOpen = true; throw new Error('A sessão expirou. Entra novamente.') }
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || 'Não foi possível concluir a ação.')
    activities = activities.map(a => a._id === id ? {...a, ...data.activity} : a)
    await load()
  }
  async function participate(a) {
    if (!session) { authOpen = true; return }
    acting = true; actionError = ''
    try { await activityAction(a._id, joined(a) ? 'leave' : 'join') }
    catch (e) { actionError = e.message }
    finally { acting = false }
  }
  function askCancel(a) {
    cancelId = a._id; cancelReason = ''; cancelError = ''
  }
  async function confirmCancel(e) {
    e.preventDefault()
    if (!cancelReason.trim()) { cancelError = 'Indica o motivo do cancelamento.'; return }
    if (mode !== 'demo') {
      acting = true; cancelError = ''
      try { await activityAction(cancelId, 'cancel', {reason:cancelReason.trim()}); cancelId = '' }
      catch (err) { cancelError = err.message }
      finally { acting = false }
      return
    }
    const a = demoCreated.find(item => item._id === cancelId)
    if (!cancelReason.trim()) { cancelError = 'Indica o motivo do cancelamento.'; return }
    if (!a) return
    if (mode !== 'demo' || !a._id.startsWith('local-')) return
    demoCreated = demoCreated.map(item => item._id === a._id ? {...item, status:'cancelled', cancellationReason:cancelReason.trim()} : item)
    activities = [...demoActivities, ...demoCreated]
    notifications = [{kind:'activity', id:a._id, title:activityName(a), text:'Atividade cancelada'}, ...notifications].slice(0,30)
    unread += 1
    persistDemo()
    cancelId = ''; cancelReason = ''
  }
  function sendDemoMessage(e) {
    e.preventDefault()
    if (mode !== 'demo' || !message.trim() || !demoJoined.includes(activityId)) return
    demoMessages = {...demoMessages, [activityId]: [...(demoMessages[activityId] || []), message.trim()]}
    message = ''; persistDemo()
  }
  function sendDemoContent(content) {
    if (mode !== 'demo' || !demoJoined.includes(activityId)) return
    demoMessages = {...demoMessages, [activityId]: [...(demoMessages[activityId] || []), content]}
    persistDemo()
  }
  function toggleSaved(id) {
    saved = saved.includes(id) ? saved.filter(s => s !== id) : [...saved,id]
    try { localStorage.setItem('viana-saved', JSON.stringify(saved)) } catch {}
  }
  function showMap(id) { navigate('mapa'); selectedId = id }
  function trailName(id) { return trails.find(t => t._id === (typeof id === 'object' ? id?._id : id))?.name || 'Percurso' }
  function activityName(a) { return a.title || a.description?.split(/[.!\n]/)[0]?.slice(0,70) || trailName(a.trail) }
  function related(id) { return activities.filter(a => (typeof a.trail === 'object' ? a.trail?._id : a.trail) === id) }
</script>

<svelte:window onkeydown={e => { if (e.key !== 'Escape') return; if (authOpen) closeAuth(); else { alertsOpen = false; formKind = ''; cancelId = '' } }}/>
<svelte:head><title>VianaUnbound · Explorar Viana</title><meta name="description" content="Explora percursos e atividades ao ar livre em Viana do Castelo."/></svelte:head>

<header class="topbar">
  <button class="brand" onclick={() => navigate('mapa')} aria-label="VianaUnbound, ir para o mapa">
    <span class="brand-mark"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 31 16 13l7 10 5-7 9 15Z" fill="white"/><circle cx="29" cy="10" r="3.3" fill="#f3a34a"/></svg></span>
    Viana<span class="brand-end">Unbound</span>
  </button>
  <nav aria-label="Navegação principal">
    {#each nav as item}
      <button class={['', {active: page === item.id}]} onclick={() => navigate(item.id)}>{item.label}</button>
    {/each}
  </nav>
  <div class="header-actions">
    <span class={['connection', {live: mode === 'live'}]}><i></i>{mode === 'live' ? 'API ligada' : mode === 'loading' ? 'A ligar' : mode === 'stale' ? 'Sem ligação' : 'Demonstração'}</span>
    <button class="bell-button" aria-label="Abrir alertas" onclick={toggleAlerts}><Icon name="bell" size={22}/>{#if unread}<span class="notification-dot"></span>{/if}</button>
    {#if session}
      <span class="connection">{session.user.name}</span>
      <button class="secondary" onclick={logout}>Sair</button>
    {:else}
      <button class="secondary" onclick={() => authOpen = true}>Entrar</button>
    {/if}
    <button class="secondary" onclick={() => openForm('trail')}><Icon name="plus" size={17}/> Criar percurso</button>
    <button class="primary" onclick={() => openForm('activity')}><Icon name="plus" size={17}/> Criar atividade</button>
  </div>
</header>

{#if page === 'mapa'}
  <main class="map-layout">
    <aside class="sidebar">
      <div class="side-heading"><span class="eyebrow">VIANA DO CASTELO</span><h1>Explorar mapa</h1><p>Descobre percursos e atividades ao ar livre.</p></div>
      <label class="search"><Icon name="search" size={19}/><input placeholder="Pesquisar percursos..." bind:value={query}/></label>
      <div class="filter-row">
        {#each filters as f}
          <button class={['chip', {chosen: filter === f.id}]} onclick={() => filter = f.id}>{#if f.icon}<Icon name={f.icon} size={15}/>{/if}{f.label}</button>
        {/each}
        <button class={['chip', {chosen: easy}]} onclick={() => easy = !easy}>Fácil</button>
      </div>
      <div class="results-heading"><span>{filtered.length} PERCURSOS</span><select aria-label="Ordenar percursos" bind:value={sort}><option value="default">Ordenar</option><option value="name">Nome</option><option value="distance">Distância</option></select></div>
      <div class="results">
        {#each filtered as t (t._id)}
          <button class={['trail-card', {'selected-card': selectedId === t._id}]} onclick={() => select(t._id, true)}>
            <span class="thumb {trailType(t)}"><Icon name={typeInfo[trailType(t)].icon} size={29}/></span>
            <span class="card-copy"><strong>{t.name}</strong><small>{trailCategoryLabel(t)} · {String(t.distanceKm).replace('.', ',')} km · {difficultyLabel[t.difficulty] || t.difficulty}</small>
              <span class="badge {statusClass(t)}"><i></i>{trailStatus(t)}</span>
            </span>
          </button>
        {:else}
          <div class="empty">Sem resultados. Experimenta outra pesquisa ou filtro.</div>
        {/each}
      </div>
      <div class="side-footer"><span class="footer-icon"><Icon name="mountain" size={18}/></span><span>VianaUnbound<small>{mode === 'demo' ? 'Dados de demonstração' : 'Exploração ao ar livre'}</small></span></div>
    </aside>
    <section class="map-area" aria-label="Mapa de percursos">
      {#if geographic}
        <GeoMap bind:this={mapRef} trails={filtered} {activities} selected={selectedId} onselect={id => select(id)} onactivity={openActivity}/>
      {:else}
        <SchematicMap bind:this={mapRef} trails={filtered} {activities} selected={selectedId} onselect={id => select(id)} onactivity={openActivity}/>
      {/if}
      <button class="map-switch" onclick={() => mapView = geographic ? 'schema' : 'geo'}><Icon name="map" size={16}/> {geographic ? 'Vista esquemática' : 'Mapa geográfico'}</button>
      <div class="weather-pill"><span class="sun-icon"><Icon name="sun" size={24}/></span><span><strong>{weather ? `${Math.round(weather.temperatureMaxC)}°C máx.` : mode === 'demo' ? '19°C · Céu limpo' : 'Meteorologia'}</strong><small>{weather ? 'Previsão diária · Viana' : mode === 'demo' ? 'Previsão de exemplo' : weatherError ? 'Indisponível' : 'A consultar...'}</small></span></div>
      {#if selected && filtered.some(t => t._id === selectedId)}
        <div class="map-popup">
          <div class="popup-type"><Icon name={typeInfo[trailType(selected)].icon} size={15}/> {trailCategoryLabel(selected)}</div>
          <strong>{selected.name}</strong>
          <small>{String(selected.distanceKm).replace('.', ',')} km · {difficultyLabel[selected.difficulty] || selected.difficulty}</small>
          <button class="primary" onclick={() => openTrail(selected._id)}>Ver percurso <Icon name="arrow" size={16}/></button>
        </div>
      {/if}
      <div class="legend"><span><i style="background:#21795e"></i>Percurso</span><span><i style="background:#d6a900"></i>Futebol</span><span><i style="background:#c9413b"></i>Basquetebol</span><span><i style="background:#4059b6"></i>Surf</span><span><i style="background:#65758b"></i>Outra atividade</span></div>
    </section>
  </main>
{:else}
  <main class="content">
    {#if page === 'percursos' && detail}
      <button class="back" onclick={() => {detailId = ''}}>← Todos os percursos</button>
      <div class="detail-grid">
        <div>
          <div class="detail-hero"><span class="hero-tag"><Icon name={typeInfo[trailType(detail)].icon} size={16}/> {trailCategoryLabel(detail)} · {difficultyLabel[detail.difficulty]}</span><h1>{detail.name}</h1></div>
          <div class="stats"><div><strong>{String(detail.distanceKm).replace('.', ',')} km</strong><small>Distância</small></div><div><strong>{duration(detail.durationMinutes)}</strong><small>Duração</small></div></div>
          <section class="panel"><h2>Sobre o percurso</h2><p>{detail.description}</p><p><strong>Partida</strong> · {detail.startLocation?.name}</p><p><strong>Chegada</strong> · {detail.endLocation?.name}</p><div class="button-row"><button class="primary" onclick={() => showMap(detail._id)}>Ver no mapa</button><button class="secondary" onclick={() => toggleSaved(detail._id)}><Icon name="star" size={17}/> {saved.includes(detail._id) ? 'Guardado' : 'Guardar'}</button></div></section>
          <section class="panel"><div class="alert-head"><h2>Estado do percurso</h2><button class="secondary" onclick={() => openForm('report', detail._id)}>Reportar estado</button></div><span class="badge {statusClass(detail)}"><i></i>{trailStatus(detail)}</span>
            {#each detail.reports || [] as r}<p>{r.comment || 'Estado atualizado'}</p>{/each}
          </section>
        </div>
        <div><section class="panel"><h2>Meteorologia</h2>{#if detailWeather}<p>{detailWeather.temperatureMinC}°C – {detailWeather.temperatureMaxC}°C</p><p>Probabilidade máxima de precipitação · {detailWeather.precipitationProbabilityMaxPercent ?? '—'}%</p>{:else}<p>{mode === 'demo' ? 'Previsão de exemplo indisponível para este percurso.' : 'Previsão indisponível.'}</p>{/if}<small>Previsão para o local de partida</small></section>
          <section class="panel"><h2>Atividades neste percurso</h2>{#each related(detail._id) as a}<button class="list-link" onclick={() => openActivity(a._id)}><strong>{activityName(a)}</strong><small>{formatDate(a.startsAt)}</small></button>{:else}<p>Sem atividades associadas.</p>{/each}</section>
        </div>
      </div>
    {:else if page === 'percursos'}
      <div class="page-heading"><span class="eyebrow">EXPLORAR</span><h1>Percursos</h1><p>Consulta os percursos disponíveis na região.</p></div>
      <div class="toolbar"><label class="search"><Icon name="search" size={18}/><input placeholder="Pesquisar percursos..." bind:value={query}/></label><button class={['chip', {chosen: savedOnly}]} onclick={() => savedOnly = !savedOnly}><Icon name="star" size={16}/> Guardados</button></div>
      <div class="cards-grid">{#each filtered as t}<button class="large-card" onclick={() => openTrail(t._id)}><span class="card-art {trailType(t)}"><Icon name={typeInfo[trailType(t)].icon} size={44}/></span><span class="large-copy"><strong>{t.name}</strong><small>{trailCategoryLabel(t)} · {String(t.distanceKm).replace('.', ',')} km · {difficultyLabel[t.difficulty]}</small><span class="badge {statusClass(t)}"><i></i>{trailStatus(t)}</span></span></button>{:else}<p>Sem percursos para mostrar.</p>{/each}</div>
    {:else if page === 'atividades' && activity}
      <button class="back" onclick={() => activityId = ''}>← Todas as atividades</button>
      <div class="detail-grid"><section class="panel"><span class="eyebrow">ATIVIDADE DE GRUPO · {activityCategoryLabel(activity)}</span><h1>{activityName(activity)}</h1><p>{activity.description}</p><p><strong>Data</strong> · {formatDate(activity.startsAt)}</p><p><strong>Encontro</strong> · {activity.meetingPoint}</p>{#if Number.isFinite(activity.location?.latitude) && Number.isFinite(activity.location?.longitude)}<p><strong>Coordenadas</strong> · {activity.location.latitude.toFixed(5)}, {activity.location.longitude.toFixed(5)}</p>{/if}<p><strong>Organizador</strong> · {activity.organizerName || '—'}</p><p><strong>Participantes</strong> · {(activity.participants?.length || 0) + (demoJoined.includes(activity._id) && !activity._id.startsWith('local-') ? 1 : 0)} / {activity.maxParticipants}</p><span class={['badge',activityState(activity)==='cancelled'?'bad':activityState(activity)==='past'?'neutral':'good']}><i></i>{activityState(activity)==='cancelled'?'Cancelada':activityState(activity)==='past'?'Já passou':'Agendada'}</span><div class="button-row">
        {#if activity.trail}<button class="secondary" onclick={() => openTrail(typeof activity.trail === 'object' ? activity.trail?._id : activity.trail)}>Ver percurso</button>{:else}<span class="badge neutral">Sem percurso associado</span>{/if}
        {#if Number.isFinite(activity.location?.latitude) && Number.isFinite(activity.location?.longitude)}<button class="secondary" onclick={() => { navigate('mapa'); mapRef?.focusPoint(activity.location) }}><Icon name="pin" size={16}/> Ver local no mapa</button>{/if}
        {#if mode === 'demo' && activity.status === 'scheduled' && !activity._id.startsWith('local-') && new Date(activity.startsAt).getTime() > Date.now()}
          <button class="primary" disabled={!demoJoined.includes(activity._id) && activity.participants.length >= activity.maxParticipants} onclick={() => toggleJoin(activity)}>{demoJoined.includes(activity._id) ? 'Sair da atividade' : 'Vou participar'}</button>
        {/if}
        {#if mode === 'demo' && activity.status === 'scheduled' && activity._id.startsWith('local-')}
          <button class="secondary" onclick={() => askCancel(activity)}>Cancelar atividade</button>
        {/if}
        {#if mode === 'live' && upcoming(activity)}
          {#if session && String(typeof activity.organizer === 'object' ? activity.organizer?._id : activity.organizer) === sessionUserId}
            <button class="secondary" onclick={() => askCancel(activity)}>Cancelar atividade</button>
          {:else}
            <button class="primary" disabled={acting || (!joined(activity) && (activity.participants?.length || 0) >= activity.maxParticipants)} onclick={() => participate(activity)}>{joined(activity) ? 'Sair da atividade' : 'Vou participar'}</button>
          {/if}
        {/if}
      </div>
      {#if actionError}<p class="form-error" role="alert">{actionError}</p>{/if}
      {#if activity.status === 'cancelled'}<p><strong>Motivo do cancelamento</strong> · {activity.cancellationReason || 'Não indicado'}</p>{/if}
      </section>
      <ActivityChat activityId={activity._id} token={session?.token} participant={mode === 'demo' ? demoJoined.includes(activity._id) : joined(activity)} currentUserId={session?.user?.id} demo={mode === 'demo'} demoMessages={demoMessages[activity._id] || []} onsendDemo={sendDemoContent}/>
      </div>
    {:else if page === 'atividades'}
      <div class="page-heading"><span class="eyebrow">EM GRUPO</span><h1>Atividades</h1><p>Encontra a próxima atividade ao ar livre.</p></div>
      <div class="activity-filters" aria-label="Filtrar atividades">
        <button class={['chip',{chosen:activityFilter==='upcoming'}]} onclick={() => activityFilter='upcoming'}>Próximas</button>
        <button class={['chip',{chosen:activityFilter==='all'}]} onclick={() => activityFilter='all'}>Todas</button>
        <button class={['chip',{chosen:activityFilter==='past'}]} onclick={() => activityFilter='past'}>Passadas</button>
        <button class={['chip',{chosen:activityFilter==='cancelled'}]} onclick={() => activityFilter='cancelled'}>Canceladas</button>
      </div>
      <div class="cards-grid">{#each visibleActivities as a}<button class={['large-card','activity-card',{'past-card':activityState(a)==='past'}]} onclick={() => openActivity(a._id)}><span class="large-copy"><span class={['badge',activityState(a)==='cancelled'?'bad':activityState(a)==='past'?'neutral':'good']}><i></i>{activityState(a)==='cancelled'?'Cancelada':activityState(a)==='past'?'Já passou':'Agendada'}</span><strong>{activityName(a)}</strong><small>{activityCategoryLabel(a)} · {formatDate(a.startsAt)} · {a.meetingPoint}</small><small>{a.participants?.length || 0} / {a.maxParticipants} participantes</small></span></button>{:else}<p>{activityFilter==='upcoming' ? 'Não há atividades futuras.' : 'Não há atividades nesta categoria.'}</p>{/each}</div>
    {:else if page === 'comunidade'}
      <div class="page-heading"><span class="eyebrow">COMUNIDADE</span><h1>Estado dos percursos</h1><p>Últimos relatos partilhados pela comunidade.</p></div>
      <section class="panel">{#each reports as r}<button class="list-link" onclick={() => openTrail(r.trail._id)}><strong>{r.trail.name}</strong><small>{r.comment || 'Estado atualizado'} · {trailStatus({status:r.status})}</small></button>{:else}<p>Ainda não existem relatos disponíveis.</p>{/each}</section>
    {/if}
  </main>
{/if}

{#if cancelId}
  <div class="overlay modal-overlay" role="presentation" onclick={e => { if (e.target === e.currentTarget) cancelId = '' }}>
    <div class="create-panel" role="dialog" aria-modal="true" aria-label="Cancelar atividade">
      <div class="alert-head"><h2>Cancelar atividade</h2><button class="icon-button" aria-label="Fechar" onclick={() => cancelId = ''}><Icon name="close"/></button></div>
      <p>Indica o motivo para informar os participantes.</p>
      <form class="create-form" onsubmit={confirmCancel}>
        <label>Motivo do cancelamento<textarea bind:value={cancelReason} maxlength="500" required placeholder="Ex. condições meteorológicas adversas"></textarea></label>
        {#if cancelError}<p class="form-error" role="alert">{cancelError}</p>{/if}
        <div class="button-row"><button type="button" class="secondary" onclick={() => cancelId = ''}>Voltar</button><button class="danger" disabled={acting}>Confirmar cancelamento</button></div>
      </form>
    </div>
  </div>
{/if}

{#if formKind}
  <DataForm kind={formKind} {trails} initialTrail={formTrail} demo={mode === 'demo'} onsave={saveForm} onclose={() => formKind = ''}/>
{/if}

{#if authOpen}
  <AuthForm onlogin={login} onclose={closeAuth}/>
{/if}

{#if alertsOpen}
  <div class="overlay" role="presentation" onclick={e => { if (e.target === e.currentTarget) alertsOpen = false }}>
    <div class="alert-panel" role="dialog" aria-modal="true" aria-label="Alertas">
      <div class="alert-head"><h2>Alertas</h2><button class="icon-button" aria-label="Fechar" onclick={() => alertsOpen = false}><Icon name="close"/></button></div>
      <p>Alterações detetadas durante esta sessão.</p>
      {#each notifications as n}<button class="list-link" onclick={() => n.kind === 'trail' ? openTrail(n.id) : openActivity(n.id)}><span class="badge {n.text === 'Atividade cancelada' ? 'bad' : 'good'}"><i></i>{n.text}</span><strong>{n.title}</strong></button>{:else}<p>Sem alertas para mostrar.</p>{/each}
    </div>
  </div>
{/if}
