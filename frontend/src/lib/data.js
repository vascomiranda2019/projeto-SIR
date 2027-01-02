const trailColor = '#21795e'

export const trailCategories = [
  { id: 'corrida', label: 'Corrida', icon: 'route' },
  { id: 'caminhada', label: 'Caminhada', icon: 'mountain' },
  { id: 'ciclismo', label: 'Ciclismo', icon: 'bike' },
  { id: 'escalada', label: 'Escalada', icon: 'mountain' },
  { id: 'outra', label: 'Outra categoria', icon: 'route' }
]

export const activityCategories = [
  { id: 'futebol', label: 'Futebol' },
  { id: 'surf', label: 'Surf' },
  { id: 'basquetebol', label: 'Basquetebol' },
  { id: 'outra', label: 'Outra categoria' }
]

export const typeInfo = Object.fromEntries(trailCategories.map(({ id, label, icon }) => [
  id,
  { label, singular: label, icon, color: trailColor }
]))

const activityCategoryInfo = {
  futebol: { label: 'Futebol', color: '#d6a900' },
  surf: { label: 'Surf', color: '#4059b6' },
  basquetebol: { label: 'Basquetebol', color: '#c9413b' },
  outra: { label: 'Outra categoria', color: '#65758b' }
}

const trailCategoryIds = new Set(trailCategories.map(({ id }) => id))
const activityCategoryIds = new Set(activityCategories.map(({ id }) => id))

export const demoTrails = [
  {
    _id: 'santa-luzia',
    name: 'Trilho de Santa Luzia',
    category: 'caminhada',
    difficulty: 'moderado',
    distanceKm: 6.2,
    durationMinutes: 130,
    status: 'transitavel',
    reports: [{
      status: 'transitavel',
      comment: 'Caminho sinalizado até ao miradouro.',
      createdAt: new Date(Date.now() - 7200000).toISOString()
    }],
    description: 'Um percurso pelo monte de Santa Luzia, com passagem pelo miradouro e vistas sobre Viana do Castelo e o rio Lima.',
    startLocation: { name: 'Centro histórico', latitude: 41.694, longitude: -8.831 },
    endLocation: { name: 'Monte de Santa Luzia', latitude: 41.711, longitude: -8.834 },
    routeCoordinates: [
      { latitude: 41.694, longitude: -8.831 },
      { latitude: 41.699, longitude: -8.836 },
      { latitude: 41.703, longitude: -8.833 },
      { latitude: 41.707, longitude: -8.837 },
      { latitude: 41.711, longitude: -8.834 }
    ]
  },
  {
    _id: 'ecovia',
    name: 'Ecovia do Rio Lima',
    category: 'ciclismo',
    difficulty: 'facil',
    distanceKm: 18,
    durationMinutes: 150,
    description: 'Percurso junto às margens do Lima, ideal para um passeio de bicicleta com paragens ao longo do rio.',
    startLocation: { name: 'Jardim Marginal', latitude: 41.691, longitude: -8.829 },
    endLocation: { name: 'Ponte de Lima', latitude: 41.767, longitude: -8.584 },
    routeCoordinates: [
      { latitude: 41.691, longitude: -8.829 },
      { latitude: 41.69, longitude: -8.811 },
      { latitude: 41.696, longitude: -8.794 },
      { latitude: 41.7, longitude: -8.77 }
    ]
  },
  {
    _id: 'cabedelo',
    name: 'Praia do Cabedelo',
    category: 'outra',
    difficulty: 'facil',
    distanceKm: 3.5,
    durationMinutes: 60,
    status: 'cuidado',
    description: 'Zona costeira do Cabedelo para atividades de mar. Consulta sempre as condições locais antes de entrar na água.',
    startLocation: { name: 'Praia do Cabedelo', latitude: 41.684, longitude: -8.849 },
    endLocation: { name: 'Areinho', latitude: 41.677, longitude: -8.848 },
    routeCoordinates: [
      { latitude: 41.684, longitude: -8.849 },
      { latitude: 41.68, longitude: -8.851 },
      { latitude: 41.677, longitude: -8.848 }
    ]
  },
  {
    _id: 'serra-arga',
    name: "Serra d’Arga · Mosteiros",
    category: 'escalada',
    difficulty: 'dificil',
    distanceKm: 11,
    durationMinutes: 240,
    status: 'cuidado',
    description: 'Caminhada de montanha pelos caminhos da Serra d’Arga, com vistas abertas sobre a região.',
    startLocation: { name: 'Mosteiros', latitude: 41.821, longitude: -8.753 },
    endLocation: { name: 'Mosteiros', latitude: 41.821, longitude: -8.753 },
    routeCoordinates: []
  }
]

export const demoActivities = [
  {
    _id: 'a1',
    trail: 'santa-luzia',
    category: 'outra',
    title: 'Caminhada ao pôr do sol',
    startsAt: new Date(Date.now() + 86400000).toISOString(),
    meetingPoint: 'Centro histórico',
    maxParticipants: 12,
    participants: Array(6).fill('demo'),
    organizerName: 'Ana S.',
    status: 'scheduled',
    description: 'Uma caminhada em grupo até ao miradouro de Santa Luzia.'
  },
  {
    _id: 'a2',
    trail: 'ecovia',
    category: 'outra',
    title: 'Passeio na Ecovia do Lima',
    startsAt: new Date(Date.now() + 3 * 86400000).toISOString(),
    meetingPoint: 'Jardim Marginal',
    maxParticipants: 15,
    participants: Array(9).fill('demo'),
    organizerName: 'Rui M.',
    status: 'scheduled',
    description: 'Passeio tranquilo ao longo do rio, com uma paragem para café.'
  },
  {
    _id: 'a3',
    trail: 'cabedelo',
    category: 'surf',
    title: 'Surf no Cabedelo',
    startsAt: new Date(Date.now() + 2 * 86400000).toISOString(),
    meetingPoint: 'Praia do Cabedelo',
    maxParticipants: 8,
    participants: Array(7).fill('demo'),
    organizerName: 'João P.',
    status: 'cancelled',
    description: 'Sessão cancelada devido às condições marítimas.'
  }
]

export const difficultyLabel = { facil: 'Fácil', moderado: 'Moderado', dificil: 'Difícil' }

export function trailStatus(trail) {
  const status = trail.reports?.at(-1)?.status || trail.status
  return ({ transitavel: 'Transitável', cuidado: 'Com cuidado', intransitavel: 'Intransitável' })[status] || 'Sem estado'
}

export function statusClass(trail) {
  const status = trail.reports?.at(-1)?.status || trail.status
  return status === 'transitavel' ? 'good' : status === 'cuidado' ? 'warn' : status === 'intransitavel' ? 'bad' : 'neutral'
}

export function trailType(trail) {
  const category = typeof trail?.category === 'string' ? trail.category.trim().toLocaleLowerCase('pt-PT') : ''
  if (trailCategoryIds.has(category)) return category
  if (category) return 'outra'

  const name = (trail?.name || '').toLocaleLowerCase('pt-PT')
  if (trail?.type === 'ciclovia' || /ecovia|ciclovia|bicicleta/.test(name)) return 'ciclismo'
  if (/corrida|running/.test(name)) return 'corrida'
  if (/escalada|climb/.test(name)) return 'escalada'
  if (trail?.type === 'surf' || /surf|praia/.test(name)) return 'outra'
  return 'caminhada'
}

export function trailCategoryLabel(trail) {
  const category = typeof trail?.category === 'string' ? trail.category.trim() : ''
  const categoryKey = category.toLocaleLowerCase('pt-PT')
  if (category && !trailCategoryIds.has(categoryKey)) return category
  if (categoryKey && trailCategoryIds.has(categoryKey)) return typeInfo[categoryKey].label
  if (trail?.type === 'surf') return 'Surf'
  return typeInfo[trailType(trail)].label
}

export function activityCategoryKey(activity) {
  const category = typeof activity?.category === 'string' ? activity.category.trim().toLocaleLowerCase('pt-PT') : ''
  if (activityCategoryIds.has(category)) return category
  if (category) return 'outra'

  const text = `${activity?.title || ''} ${activity?.description || ''}`.toLocaleLowerCase('pt-PT')
  if (/futebol|football/.test(text)) return 'futebol'
  if (/surf/.test(text)) return 'surf'
  if (/basquetebol|basketball/.test(text)) return 'basquetebol'
  return 'outra'
}

export function activityCategoryLabel(activity) {
  const category = typeof activity?.category === 'string' ? activity.category.trim() : ''
  const categoryKey = category.toLocaleLowerCase('pt-PT')
  if (category && !activityCategoryIds.has(categoryKey)) return category
  return activityCategoryInfo[activityCategoryKey(activity)].label
}

export function activityCategoryColor(activity) {
  return activityCategoryInfo[activityCategoryKey(activity)].color
}

export function formatDate(value) {
  return new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}

export function duration(minutes) {
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h${minutes % 60 ? String(minutes % 60).padStart(2, '0') : ''}` : `${minutes} min`
}
