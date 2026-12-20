// Player artwork, spoken variants and editor titles share the same IDs.
export const players = {
  kim: [828159, 'Kim', 'kim minjae'],
  ito: [851626, 'Ito', 'ito hiroki'],
  jurasek: [1247323, 'Jurásek', 'jurásek jurasek'],
  kubiak: [1782189, 'Kubiak', 'kubiak kubiack'],
  karl: [1737700, 'Karl', 'karl lennart'],
  olise: [1029063, 'Olise', 'olise michael'],
  suleiman: [1840847, 'Suleiman', 'suleiman suleyman'],
  burkardt: [947901, 'Burkardt', 'burkardt burkhardt'],
  silva: [1050158, 'Silva', 'silva fábio fabio'],
  knauff: [1175708, 'Knauff', 'knauff knauf ansgar'],
  ebnoutalib: [1447050, 'Ebnoutalib', 'ebnoutalib talib ebnou'],
  uzun: [1367924, 'Uzun', 'uzun'],
  chaibi: [1345875, 'Chaïbi', 'chaïbi chaibi'],
  nmecha: [966019, 'Nmecha', 'nmecha felix'],
  schlotterbeck: [1002058, 'Schlotterbeck', 'schlotterbeck nico'],
  schick: [540097, 'Schick', 'schick patrik'],
  fernandez: [1199959, 'Fernández', 'fernández fernandez'],
  anton: [664970, 'Anton', 'anton antons'],
}
const squads = {
  prag: ['kim', 'ito', 'jurasek', 'kubiak', 'karl', 'olise', 'suleiman'],
  pokal: [
    'burkardt',
    'silva',
    'knauff',
    'ebnoutalib',
    'uzun',
    'chaibi',
    'nmecha',
  ],
  bayer: ['anton', 'nmecha', 'schlotterbeck', 'schick', 'fernandez'],
}
export const aliases = Object.fromEntries(
  Object.entries(squads).map(([id, keys]) => [
    id,
    Object.fromEntries(keys.map((k) => [k, players[k][2]])),
  ]),
)
export const playerCues = (id) =>
  Object.entries(aliases[id]).map(([k, s]) => [
    new RegExp('^(' + s.replaceAll(' ', '|') + ')$'),
    k,
  ])
