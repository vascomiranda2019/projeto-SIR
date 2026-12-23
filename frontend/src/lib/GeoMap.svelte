<script>
  import Icon from './Icon.svelte'
  import { trailType, typeInfo } from './data.js'
  let { trails = [], selected = '', onselect = () => {} } = $props()
  let width = $state(900), height = $state(700), zoom = $state(12)
  let center = $state({ latitude: 41.705, longitude: -8.815 })
  let origin = null, dragging = $state(false), tileError = $state(false)
  const world = z => 256 * 2 ** z
  function project(p, z) {
    const lat = Math.max(-85, Math.min(85, p.latitude)) * Math.PI / 180
    return [(p.longitude + 180) / 360 * world(z), (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * world(z)]
  }
  function unproject(x, y, z) {
    return { longitude: ((x / world(z) * 360) % 360 + 360) % 360 - 180,
      latitude: Math.atan(Math.sinh(Math.PI * (1 - 2 * Math.max(0, Math.min(world(z), y)) / world(z)))) * 180 / Math.PI }
  }
  let centerPixel = $derived(project(center, zoom))
  let left = $derived(centerPixel[0] - width / 2), top = $derived(centerPixel[1] - height / 2)
  let tiles = $derived.by(() => {
    const list = [], n = 2 ** zoom
    for (let x = Math.floor(left / 256); x <= Math.floor((left + width) / 256); x++) {
      for (let y = Math.floor(top / 256); y <= Math.floor((top + height) / 256); y++) {
        if (y < 0 || y >= n) continue
        list.push({ x, y, tx: ((x % n) + n) % n, px: x * 256 - left, py: y * 256 - top })
      }
    }
    return list
  })
  function screen(p) {
    if (!p || !Number.isFinite(p.latitude) || !Number.isFinite(p.longitude)) return null
    const [x,y] = project(p, zoom)
    return [x - left, y - top]
  }
  function route(t) { return (t.routeCoordinates || []).map(screen).filter(Boolean).map(p => p.join(',')).join(' ') }
  function down(e) {
    if (e.button !== 0) return
    origin = [e.clientX, e.clientY, ...centerPixel]
    dragging = true
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e) {
    if (!origin) return
    center = unproject(origin[2] - e.clientX + origin[0], origin[3] - e.clientY + origin[1], zoom)
  }
  function up() { origin = null; dragging = false }
  function changeZoom(delta) { zoom = Math.max(3, Math.min(18, zoom + delta)); tileError = false }
  export function focusTrail(t) {
    if (t?.startLocation) { center = t.startLocation; zoom = 13; tileError = false }
  }
  function reset() { center = { latitude: 41.705, longitude: -8.815 }; zoom = 12; tileError = false }
</script>
<div class="map-frame geo-map" bind:clientWidth={width} bind:clientHeight={height}>
  <svg class={['map-canvas', {dragging}]} viewBox="0 0 {width} {height}" role="application" aria-label="Mapa geográfico interativo" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    {#each tiles as tile (`${zoom}/${tile.x}/${tile.y}`)}
      <image href="https://tile.openstreetmap.org/{zoom}/{tile.tx}/{tile.y}.png" x={tile.px} y={tile.py} width="256" height="256" onerror={() => tileError = true}/>
    {/each}
    {#each trails as t (t._id)}
      {#if t.routeCoordinates?.length > 1}
        <polyline points={route(t)} fill="none" stroke={typeInfo[trailType(t)].color} stroke-width={selected === t._id ? 5 : 3} stroke-dasharray="2 7" stroke-linecap="round" pointer-events="none"/>
      {/if}
      {#if screen(t.startLocation)}
        <g transform="translate({screen(t.startLocation)[0]} {screen(t.startLocation)[1]})" role="button" tabindex="0" aria-label="Selecionar {t.name}" onpointerdown={e => e.stopPropagation()} onclick={() => onselect(t._id)} onkeydown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onselect(t._id) } }} style="cursor:pointer">
          {#if selected === t._id}<circle r="20" fill={typeInfo[trailType(t)].color} opacity=".25"/>{/if}
          <path d="M0 5C-3 0-12-7-12-16a12 12 0 1 1 24 0C12-7 3 0 0 5Z" fill={typeInfo[trailType(t)].color} stroke="white" stroke-width="2"/><circle cy="-16" r="4" fill="white"/>
        </g>
      {/if}
    {/each}
  </svg>
  <div class="map-controls">
    <button aria-label="Aproximar" onclick={() => changeZoom(1)}><Icon name="plus" size={18}/></button>
    <button aria-label="Afastar" onclick={() => changeZoom(-1)}><Icon name="minus" size={18}/></button>
    <button aria-label="Repor vista" onclick={reset}><Icon name="locate" size={18}/></button>
  </div>
  {#if tileError}<div class="tile-warning">Mapa de base indisponível. Experimenta a vista esquemática.</div>{/if}
  <div class="map-credit">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors</div>
</div>
