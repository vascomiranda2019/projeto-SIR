export const demoTrails = [
  { _id: 'santa-luzia', name: 'Trilho de Santa Luzia', difficulty: 'moderado', distanceKm: 6.2, durationMinutes: 130, elevationGainM: 410, type: 'trilho', status: 'transitavel', reports: [{status:'transitavel', comment:'Caminho sinalizado até ao miradouro.', createdAt: new Date(Date.now() - 7200000).toISOString()}], description: 'Um percurso pelo monte de Santa Luzia, com passagem pelo miradouro e vistas sobre Viana do Castelo e o rio Lima.', startLocation: { name: 'Centro histórico', latitude: 41.694, longitude: -8.831 }, endLocation: { name: 'Monte de Santa Luzia', latitude: 41.711, longitude: -8.834 }, routeCoordinates: [{latitude:41.694,longitude:-8.831},{latitude:41.699,longitude:-8.836},{latitude:41.703,longitude:-8.833},{latitude:41.707,longitude:-8.837},{latitude:41.711,longitude:-8.834}] },
  { _id: 'ecovia', name: 'Ecovia do Rio Lima', difficulty: 'facil', distanceKm: 18, durationMinutes: 150, elevationGainM: 45, type: 'ciclovia', status: 'transitavel', description: 'Percurso junto às margens do Lima, ideal para um passeio de bicicleta com paragens ao longo do rio.', startLocation: { name: 'Jardim Marginal', latitude: 41.691, longitude: -8.829 }, endLocation: { name: 'Ponte de Lima', latitude: 41.767, longitude: -8.584 }, routeCoordinates: [{latitude:41.691,longitude:-8.829},{latitude:41.690,longitude:-8.811},{latitude:41.696,longitude:-8.794},{latitude:41.70,longitude:-8.77}] },
  { _id: 'cabedelo', name: 'Praia do Cabedelo', difficulty: 'facil', distanceKm: 3.5, durationMinutes: 60, elevationGainM: 15, type: 'surf', status: 'cuidado', description: 'Zona costeira do Cabedelo para atividades de mar. Consulta sempre as condições locais antes de entrar na água.', startLocation: { name: 'Praia do Cabedelo', latitude: 41.684, longitude: -8.849 }, endLocation: { name: 'Areinho', latitude: 41.677, longitude: -8.848 }, routeCoordinates: [{latitude:41.684,longitude:-8.849},{latitude:41.68,longitude:-8.851},{latitude:41.677,longitude:-8.848}] },
  { _id: 'serra-arga', name: "Serra d’Arga · Mosteiros", difficulty: 'dificil', distanceKm: 11, durationMinutes: 240, elevationGainM: 620, type: 'trilho', status: 'cuidado', description: 'Caminhada de montanha pelos caminhos da Serra d’Arga, com vistas abertas sobre a região.', startLocation: { name: 'Mosteiros', latitude: 41.821, longitude: -8.753 }, endLocation: { name: 'Mosteiros', latitude: 41.821, longitude: -8.753 }, routeCoordinates: [] }
]
export const demoActivities = [
  { _id: 'a1', trail: 'santa-luzia', title: 'Caminhada ao pôr do sol', startsAt: new Date(Date.now() + 86400000).toISOString(), meetingPoint: 'Centro histórico', maxParticipants: 12, participants: Array(6).fill('demo'), organizerName: 'Ana S.', status: 'scheduled', description: 'Uma caminhada em grupo até ao miradouro de Santa Luzia.' },
  { _id: 'a2', trail: 'ecovia', title: 'Passeio na Ecovia do Lima', startsAt: new Date(Date.now() + 3 * 86400000).toISOString(), meetingPoint: 'Jardim Marginal', maxParticipants: 15, participants: Array(9).fill('demo'), organizerName: 'Rui M.', status: 'scheduled', description: 'Passeio tranquilo ao longo do rio, com uma paragem para café.' },
  { _id: 'a3', trail: 'cabedelo', title: 'Surf no Cabedelo', startsAt: new Date(Date.now() + 2 * 86400000).toISOString(), meetingPoint: 'Praia do Cabedelo', maxParticipants: 8, participants: Array(7).fill('demo'), organizerName: 'João P.', status: 'cancelled', description: 'Sessão cancelada devido às condições marítimas.' }
]
export const typeInfo = {
  trilho: { label: 'Trilhos', singular: 'Trilho pedestre', icon: 'mountain', color: '#21795e' },
  ciclovia: { label: 'Ciclovias', singular: 'Ciclovia', icon: 'bike', color: '#dd8139' },
  surf: { label: 'Surf', singular: 'Surf', icon: 'wave', color: '#4059b6' }
}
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
  if (trail.type && typeInfo[trail.type]) return trail.type
  const name = trail.name.toLowerCase()
  return /surf|praia/.test(name) ? 'surf' : /ecovia|ciclovia|bicicleta/.test(name) ? 'ciclovia' : 'trilho'
}
export function formatDate(value) {
  return new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}
export function duration(minutes) {
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h${minutes % 60 ? String(minutes % 60).padStart(2, '0') : ''}` : `${minutes} min`
}
