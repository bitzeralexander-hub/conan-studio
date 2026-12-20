// Excerpts from the supplied Instagram screen recording. Times are relative to each excerpt.
const prague =
  'https://app.fcbayern.com/de/news/spielberichte/2026/12/spielbericht-champions-league-fc-bayern-slavia-prag'
const ard =
  'https://www.sportschau.de/fussball/championsleague/bayern-bangt-nach-abwehr-debakel-gegen-prag-ums-achtelfinale,spielbericht-bayern-muenchen-slavia-prag-100.html'
const frankfurt =
  'https://profis.eintracht.de/news/viertelfinale-und-dreierpack-180764/'
const ticker =
  'https://profis.eintracht.de/dfb-pokal/spielplan/eintracht-frankfurt-borussia-dortmund/liveticker/'
const league =
  'https://www.bundesliga.com/de/bundesliga/news/borussia-dortmund-bayer-04-leverkusen-spieltag-11-spielbericht-highlights-40219'
const dortmund =
  'https://www.bvb.de/de/de/aktuelles/news/news.html/2026/11/29/BVB-verliert-gegen-Bayer-bleibt-aber-vorn.html'
const short = (id) => 'https://www.youtube.com/shorts/' + id
export const archive = [
  {
    id: 'prag',
    teams: ['fcb', 'slp'],
    home: 'Bayern München',
    away: 'Slavia Prag',
    label: 'Bayern · Slavia Prag',
    date: '08.12.2026',
    stadium: 'Allianz Arena, München',
    score: '3:5',
    competition: 'Champions League',
    round: '6. Spieltag',
    bg: 'reel/prague.jpg',
    headline: 'Drei eigene Tore und trotzdem keine Punkte',
    summary:
      'Bayern kommt zweimal auf ein Tor heran. Nach dem Treffer von Michael Olise braucht Slavia gerade einmal zwei Minuten für die Antwort.',
    excerpt: '1:55 bis 2:12',
    clip: 'QMyRqkurgzQ',
    instagram: 'DgtSBEmIv8g',
    lines: [
      [0, 'Bayern kollabiert gerade und das hat einen klaren Grund.'],
      [3, 'Und nein, es sind nicht die Verletzten.'],
      [
        5,
        'Schaut euch die Startelf gegen Slavia an. Bis auf Ausnahmen waren das nur Topspieler.',
      ],
      [
        9,
        'Es ist auch nicht Min-jae Kim, der zwar bodenlos war gegen Prag, aber jetzt als Wurzel allen Übels dargestellt wird.',
      ],
      [
        14,
        'Und es ist auch nicht eine historische Overperformance von Slavia.',
      ],
    ],
    events: [
      ['5′', 'Ito trifft früh', 'Hiroki Ito bringt Bayern in Führung.'],
      ['19′', 'Prag gleicht aus', 'David Jurásek erzielt das 1:1.'],
      [
        '39′',
        'Slavia dreht das Spiel',
        'Oskar Kubiak schießt die Gäste in Führung.',
      ],
      ['45+1′', 'Doppelpack vor der Pause', 'Jurásek erhöht auf 1:3.'],
      [
        '49′',
        'Karl verkürzt',
        'Lennart Karl bringt Bayern kurz nach der Pause wieder heran.',
      ],
      [
        '64′',
        'Konter zum 2:4',
        'Jurásek legt für Kubiaks zweiten Treffer auf.',
      ],
      ['76′', 'Olise macht es spannend', 'Michael Olise verkürzt auf 3:4.'],
      [
        '78′',
        'Prag antwortet sofort',
        'Mubarak Suleiman bestraft einen Münchner Ballverlust mit dem 3:5.',
      ],
    ],
    reports: [
      [prague, 'FC Bayern · Alle acht Tore'],
      [ard, 'Sportschau · Bayerns Defensive'],
    ],
    script: `Ihr schießt zu Hause drei Tore gegen Slavia Prag. Und verliert mit zwei Toren Unterschied. Wie geht das denn bitte?

Jetzt zeigen alle auf Kim. Aber guckt euch mal diese zwei Minuten an. Michael Olise macht in der sechsundsiebzigsten das drei zu vier. Die ganze Arena denkt, jetzt geht hier noch was. Und dann? Fehlpass im Aufbau. Suleiman sagt Danke. Drei zu fünf.

Und genau das ist ja vorher schon passiert. Lennart Karl bringt dich ran, du läufst in den nächsten Konter und Kubiak stellt den alten Abstand wieder her.

Wie willst du so ein Spiel drehen? Mein Name ist Conan. Was meint ihr?`,
  },
  {
    id: 'pokal',
    teams: ['sge', 'bvb'],
    home: 'Eintracht Frankfurt',
    away: 'Borussia Dortmund',
    label: 'Frankfurt · BVB',
    date: '02.12.2026',
    stadium: 'Deutsche Bank Park, Frankfurt',
    score: '5:2',
    competition: 'DFB-Pokal',
    round: 'Achtelfinale',
    bg: 'reel/cup.jpg',
    headline: 'Drei Tore für Ebnoutalib, Pokal-Aus für den BVB',
    summary:
      'Dortmund kommt in der 86. Minute auf 3:2 heran. Frankfurt trifft in der Nachspielzeit noch zweimal.',
    excerpt: '2:24 bis 2:38',
    clip: 'SknxAcL-9N0',
    instagram: 'DgdwCOQoTZ9',
    lines: [
      [0, 'Dortmunds Pokal-Aus ist eine verdiente Ohrfeige.'],
      [3, 'Obwohl sie die bessere Mannschaft waren.'],
      [
        5,
        'Aber Ebnoutalib zeigt in 27 Minuten dreimal die eine Qualität, die Dortmund viel zu oft gefehlt hat.',
      ],
    ],
    events: [
      [
        '15′',
        'Burkardt vom Punkt',
        'Jonathan Burkardt trifft per Elfmeter zum 1:0.',
      ],
      [
        '52′',
        'Silva gleicht aus',
        'Fábio Silva kommt vor Robin Koch an den Ball und trifft ins lange Eck.',
      ],
      [
        '68′',
        'Knauff bleibt dran',
        'Nach einem Dortmunder Einwurf erobert Ansgar Knauff den Ball und legt für Younes Ebnoutalib auf.',
      ],
      [
        '81′',
        'Der zweite Streich',
        'Can Uzun rutscht aus. Ebnoutalib reagiert und schießt ins kurze Eck.',
      ],
      ['86′', 'Anschluss für Dortmund', 'Felix Nmecha verkürzt auf 3:2.'],
      [
        '90+2′',
        'Frankfurt zieht davon',
        'Farès Chaïbi trifft auf Vorlage von Uzun.',
      ],
      [
        '90+4′',
        'Dreierpack komplett',
        'Ebnoutalib schießt das 5:2. Frankfurt steht im Viertelfinale.',
      ],
    ],
    reports: [
      [frankfurt, 'Eintracht Frankfurt · Spielbericht'],
      [ticker, 'Eintracht Frankfurt · Liveticker'],
    ],
    script: `Wie kann Dortmund in der sechsundachtzigsten Minute noch am Ausgleich schnuppern und am Ende fünf Stück kassieren?

Guckt euch mal den zweiten Frankfurter Treffer an. Dortmund hat Einwurf. Dortmund! Ansgar Knauff holt sich den Ball, setzt noch mal nach und legt ihn zurück. Ebnoutalib macht das Ding.

Beim nächsten Tor rutscht Can Uzun weg. Wer reagiert als Erster? Wieder Ebnoutalib.

Dann trifft Nmecha zum drei zu zwei. Jetzt musst du doch zumindest die Verlängerung erzwingen. Stattdessen treffen Chaïbi und zum dritten Mal Ebnoutalib. Fünf zu zwei. Frankfurt ist weiter.

Mein Name ist Conan. Wo hat der BVB das Spiel verloren?`,
  },
  {
    id: 'bayer',
    teams: ['bvb', 'b04'],
    home: 'Borussia Dortmund',
    away: 'Bayer Leverkusen',
    label: 'BVB · Leverkusen',
    date: '29.11.2026',
    stadium: 'Signal Iduna Park, Dortmund',
    score: '1:2',
    competition: 'Bundesliga',
    round: '11. Spieltag',
    bg: 'reel/turn.jpg',
    headline: 'Dortmund verspielt die Führung und bleibt Erster',
    summary:
      'Nmecha trifft früh. Schick und Fernández drehen das Spiel innerhalb von elf Minuten. Nach dem Spieltag trennen die ersten fünf Teams nur zwei Punkte.',
    excerpt: '2:53 bis 3:02',
    clip: 'JEjCOqbVh84',
    instagram: 'DgV7tGhuYZa',
    lines: [
      [0, 'Dortmund versprüht schon wieder Meisterpanik.'],
      [
        3,
        'Oder wie erklären wir uns, dass der BVB genau dann, als er die Tabellenführung live auf vier Punkte geschraubt hat …',
      ],
    ],
    events: [
      [
        '8′',
        'Nmecha zum 1:0',
        'Waldemar Anton gewinnt den Ball. Felix Nmecha dribbelt durch die Abwehr und trifft flach.',
      ],
      [
        '45+2′',
        'Das 2:0 zählt nicht',
        'Nico Schlotterbeck köpft ein. Serhou Guirassy stand zuvor im Abseits.',
      ],
      ['69′', 'Schick gleicht aus', 'Patrik Schick erzielt das 1:1 für Bayer.'],
      [
        '80′',
        'Fernández dreht die Partie',
        'Nach seiner eigenen Flanke läuft Ezequiel Fernández bis zum zweiten Pfosten durch und köpft das 1:2.',
      ],
    ],
    reports: [
      [league, 'Bundesliga · Spielverlauf und Statistik'],
      [dortmund, 'BVB · Bericht und Tabellenlage'],
    ],
    script: `Vier Punkte Vorsprung hatte Dortmund zwischendurch in der Live-Tabelle. Und am Ende trennen den Ersten und den Fünften gerade mal zwei Punkte.

Dabei fängt das gegen Leverkusen so gut an. Anton gewinnt den Ball und Nmecha dribbelt sich da durch, als wäre das hier ein Trainingsspiel. Kurz vor der Pause köpft Schlotterbeck sogar das zweite. Zählt aber nicht. Abseits.

Und dann reichen Leverkusen elf Minuten. Schick gleicht aus. Und jetzt achtet mal auf Fernández. Der flankt selbst, läuft durch und köpft am zweiten Pfosten den Siegtreffer.

Wer muss da mitgehen? Mein Name ist Conan. Was meint ihr?`,
  },
].map((m) => ({
  ...m,
  events: m.events.map(([time, title, text]) => ({ time, title, text })),
  sources: [
    { title: 'Conan Furlong · Original auf YouTube', url: short(m.clip) },
    ...m.reports.map(([url, title]) => ({ url, title })),
  ],
  comments: [
    {
      text: m.lines[0][1],
      source: 'Conan Furlong · Reel-Ausschnitt',
      url: short(m.clip),
    },
  ],
}))
