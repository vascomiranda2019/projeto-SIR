<script>
  let { name, size = 20 } = $props()
  const paths = {
    search: 'm21 21-4.4-4.4 M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    map: 'm3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15',
    route: 'M6 17a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M18 1a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M8 18c2-3 2-4 0-6s-1-5 3-6l4-2',
    calendar: 'M4 5h16v16H4z M8 2v6 M16 2v6 M4 10h16',
    users: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M20 21v-2a4 4 0 0 0-3-4 M16 3a4 4 0 0 1 0 8',
    bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
    pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    mountain: 'm2 20 7-12 4 6 3-5 6 11z M6 13l3 2 2-3',
    bike: 'M8 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M24 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M4 17l5-9 5 9H4 M14 17l5-11h-4 M7 8h4',
    wave: 'M2 7c3-4 5 4 9 0s6 4 11 0 M2 13c3-4 5 4 9 0s6 4 11 0 M2 19c3-4 5 4 9 0s6 4 11 0',
    plus: 'M12 5v14 M5 12h14', minus: 'M5 12h14',
    star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    arrow: 'M5 12h14 m-6-6 6 6-6 6',
    clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M12 6v6l4 2',
    sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2',
    close: 'M6 6l12 12 M18 6 6 18',
    locate: 'M12 2v3 M12 19v3 M2 12h3 M19 12h3 M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',
    filter: 'M3 6h18 M6 12h12 M9 18h6'
  }
</script>
<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={paths[name] || ''}/></svg>
