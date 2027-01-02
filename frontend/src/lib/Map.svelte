<script>
  import Icon from './Icon.svelte'
  import { activityCategoryColor, activityCategoryLabel, trailType, typeInfo } from './data.js'
  let { trails = [], activities = [], selected = '', onselect = () => {}, onactivity = () => {} } = $props()
  let width = $state(900), height = $state(700), zoom = $state(1), panX = $state(0), panY = $state(0)
  let dragging = $state(false), origin = null
  let scale = $derived(Math.max(width / 1100, height / 850) * zoom)
  const project = p => [((p?.longitude ?? -8.82) + 8.87) * 11000, (41.73 - (p?.latitude ?? 41.70)) * 17000]
  const point = t => project(t.startLocation)
  const line = t => (t.routeCoordinates || []).map(p => project(p).join(',')).join(' ')
  function down(e) {
    if (e.button !== 0) return
    origin = [e.clientX, e.clientY, panX, panY]
    dragging = true
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e) {
    if (!origin) return
    panX = origin[2] + e.clientX - origin[0]
    panY = origin[3] + e.clientY - origin[1]
  }
  function up() { origin = null; dragging = false }
  function reset() { zoom = 1; panX = 0; panY = 0 }
  function focus(t) {
    if (!t) return reset()
    const [x,y] = point(t)
    zoom = 1.5
    const s = Math.max(width / 1100, height / 850) * zoom
    panX = (550 - x) * s
    panY = (425 - y) * s
  }
  export function focusTrail(t) { focus(t) }
  export function focusPoint(location) {
    if (!location || !Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)) return
    const [x,y] = project(location)
    zoom = 1.5
    const s = Math.max(width / 1100, height / 850) * zoom
    panX = (550 - x) * s
    panY = (425 - y) * s
  }
</script>
<div class="map-frame" bind:clientWidth={width} bind:clientHeight={height}>
  <svg class={['map-canvas', {dragging}]} viewBox="0 0 {width} {height}" role="application" aria-label="Mapa esquemático interativo de percursos" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    <defs>
      <pattern id="map-grid" width="38" height="38" patternUnits="userSpaceOnUse"><path d="M38 0H0V38" fill="none" stroke="#718a77" stroke-opacity=".09" stroke-width="1"/></pattern>
      <pattern id="water-lines" width="38" height="24" patternUnits="userSpaceOnUse"><path d="M4 13h12 M23 5h8" stroke="#fff" stroke-opacity=".25" stroke-width="1.5" stroke-linecap="round"/></pattern>
    </defs>
    <rect width="100%" height="100%" fill="#dfe8d9"/>
    <g transform="translate({width/2 + panX} {height/2 + panY}) scale({scale}) translate(-550 -425)">
      <rect x="-5000" y="-5000" width="11000" height="11000" fill="#e5eadf"/>
      <rect width="1100" height="850" fill="url(#map-grid)"/>
      <path d="M510 -60C575 52 543 117 600 209S771 310 893 294 1040 345 1160 301V-60Z" fill="#c6dabb"/>
      <path d="M720 850C728 767 850 732 956 753s164 32 220 9v120Z" fill="#c7dbbd"/>
      <path d="M640 426c40-83 122-92 201-61s174 10 268-31v142c-120 44-219-18-310 3s-125 33-159-53Z" fill="#d3e2ca"/>
      <g fill="none" stroke="#86a483" stroke-opacity=".28" stroke-width="1.4">
        {#each Array.from({length: 9}, (_,i) => i) as i}
          <path d="M{534+i*13} -30 C {600+i*10} {80-i*5}, {555+i*15} {180-i*5}, {685+i*16} {237-i*6} S {952+i*10} {237-i*9}, 1150 {276-i*9}"/>
        {/each}
      </g>
      <path d="M-40 -30H174c-14 123-25 210-8 324s-12 219-6 304 31 130 23 282H-40Z" fill="#bddbe9"/>
      <path d="M-40 -30H174c-14 123-25 210-8 324s-12 219-6 304 31 130 23 282H-40Z" fill="url(#water-lines)"/>
      <path d="M156 646c117-24 238 8 355 24 181 27 341 1 601-45v91c-242 52-424 68-613 36-135-23-242-45-340-33Z" fill="#bddbe9"/>
      <path d="M168 645c117-22 237 9 343 25 181 27 341 1 601-45 M163 727c94-13 201 10 336 33 189 32 371 16 613-36" fill="none" stroke="#a8cbdc" stroke-width="2"/>
      <g fill="none" stroke="#fafbf6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M307 -20L323 202 319 424 335 654 M335 749l8 131 M164 613L372 612 569 603 810 595 1120 565" stroke-width="10"/>
        <path d="M170 312l149 5 157-8 102-17 M328 470l143-25 132-10 115 18 178 1 224-30 M466 60l43 135 57 112 74 105 M678 281l-52 97-67 116-62 111 M482 758l35 125 M892 -30l-5 155 18 112 M784 595l30-99 31-48 M190 805l155 1 119-15 M235 92l75 38 160 19" stroke-width="6"/>
        <path d="M365 182l-7 91 45 93-13 80 M422 219l-29 87 54 62 37 61 M190 395l125-9 M188 451l124-7 M196 512l123-13 M202 558l127-10 M370 536l123-28 M731 345l70 19 76 8 M938 490l119-18" stroke-width="3"/>
      </g>
      <g font-family="system-ui, sans-serif" font-weight="600" font-size="18" fill="#637869" pointer-events="none">
        <text x="605" y="115" fill="#5b7955">Monte de Santa Luzia</text>
        <text x="222" y="575">Centro histórico</text>
        <text x="765" y="408">Meadela</text>
        <text x="280" y="832">Cabedelo</text>
        <text x="555" y="715" font-style="italic" fill="#57829a">Rio Lima</text>
        <text transform="translate(85 465) rotate(-90)" font-style="italic" fill="#57829a">Oceano Atlântico</text>
      </g>
      {#each trails as trail (trail._id)}
        {#if trail.routeCoordinates?.length > 1}
          <polyline points={line(trail)} fill="none" stroke={typeInfo[trailType(trail)].color} stroke-width={selected === trail._id ? 5 : 3.5} stroke-dasharray="1 9" stroke-linecap="round" opacity=".92" pointer-events="none"/>
        {/if}
      {/each}
      {#each trails as trail (trail._id)}
        <g transform="translate({point(trail)[0]} {point(trail)[1]})" role="button" tabindex="0" aria-label="Partida do percurso {trail.name}" onpointerdown={e => e.stopPropagation()} onclick={() => onselect(trail._id)} onkeydown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onselect(trail._id) } }} style="cursor:pointer">
          {#if selected === trail._id}<circle r="11" fill={typeInfo[trailType(trail)].color} opacity=".2"/>{/if}
          <circle r="5" fill={typeInfo[trailType(trail)].color} stroke="white" stroke-width="2"/>
        </g>
        <g transform="translate({project(trail.endLocation)[0]} {project(trail.endLocation)[1]})" role="button" tabindex="0" aria-label="Chegada do percurso {trail.name}" onpointerdown={e => e.stopPropagation()} onclick={() => onselect(trail._id)} onkeydown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onselect(trail._id) } }} style="cursor:pointer">
          {#if selected === trail._id}<circle r="20" fill={typeInfo[trailType(trail)].color} opacity=".2"/>{/if}
          <path d="M0 5C-3 0-12-7-12-16a12 12 0 1 1 24 0C12-7 3 0 0 5Z" fill={typeInfo[trailType(trail)].color} stroke="white" stroke-width="2"/>
          <circle cy="-16" r="4" fill="white"/>
        </g>
      {/each}
      {#each activities as activity (activity._id)}
        {#if !activity.trail && activity.location}
          <g transform="translate({project(activity.location)[0]} {project(activity.location)[1]})" role="button" tabindex="0" aria-label="Atividade {activityCategoryLabel(activity)}: {activity.title || activity.description}" onpointerdown={e => e.stopPropagation()} onclick={() => onactivity(activity._id)} onkeydown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onactivity(activity._id) } }} style="cursor:pointer">
            <circle r="12" fill={activityCategoryColor(activity)} stroke="white" stroke-width="2.5"/>
          </g>
        {/if}
      {/each}
    </g>
  </svg>
  <div class="map-controls">
    <button aria-label="Aproximar" onclick={() => zoom = Math.min(4, zoom * 1.35)}><Icon name="plus" size={18}/></button>
    <button aria-label="Afastar" onclick={() => zoom = Math.max(.5, zoom / 1.35)}><Icon name="minus" size={18}/></button>
    <button aria-label="Repor vista" onclick={reset}><Icon name="locate" size={18}/></button>
  </div>
  <div class="map-credit">Mapa esquemático · Viana do Castelo</div>
</div>
