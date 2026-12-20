import { archive } from './archive.js'
// Eigene Moderationen, sprachlich bereinigt. Zeitmarken beziehen sich auf die Aufnahme.
export const original = {
  ...Object.fromEntries(archive.map((m) => [m.id, m.lines])),
  fcb: [
    [
      0,
      'Dayot Upamecano hat diese Saison genauso viele Bundesliga-Tore wie Harry Kane. Vier!',
    ],
    [6, 'Klar, Kane fehlt verletzt, aber Upa ist Innenverteidiger!'],
    [
      9,
      'Und gegen Bremen führt er die Bayern zum ersten Mal als Kapitän aufs Feld.',
    ],
    [13, 'Díaz macht das eins zu null, dann wird Werder mutiger.'],
    [17, 'Und genau da kommt Bischofs Ecke an den zweiten Pfosten.'],
    [20, 'Upa steigt hoch. Zwei zu null.'],
    [22, 'Ich würde ihm die Binde öfter geben.'],
    [24, 'Mein Name ist Conan. Was meint ihr?'],
  ],
  bvb: [
    [
      0,
      'Der BVB verschleudert seine eigene Meisterchance, weil das in Leipzig war die schwarz-gelbe Selbstzerstörung des Tabellenführers.',
    ],
    [
      7,
      'Antons Ellbogen und Ryersons Doppel-Crashout kommen beide ganz klar aus der Kategorie unnötig und unclever.',
    ],
    [
      14,
      'Beide sind klare Platzverweise und beide die besten Beispiele dafür, wie Dortmund seine eigene Meisterchance minimiert.',
    ],
    [
      20,
      'Zitat Nico Schlotterbeck, sie haben sich von Leipzig an die Wand spielen lassen.',
    ],
    [
      23,
      'Also lasst euch bitte nicht ablenken von dieser langen Überzahl oder von dem zugegeben sehr grenzwertigen Nicht-Elfer-Call bei Henrichs’ offener Sohle gegen Anton.',
    ],
    [
      32,
      'Dortmund hatte in 90 Minuten null Schüsse aufs Tor, ist also nach Leipzig gefahren mit einem schönen Weihnachtsgeschenk, in dem drei Punkte waren.',
    ],
    [
      40,
      'Und wenn die von Minute eins an diese BVB-Abwehr mit Nkunku, mit Nusa komplett auseinanderspielen, dann kannst du froh sein, dass Dortmunds Baum an Weihnachten nicht komplett brennt.',
    ],
    [
      48,
      'Denn wenn Baumgartner und Rômulo das offene Tor nicht verfehlen, dann wird das hier eine richtige Packung.',
    ],
    [
      52,
      'Und ich verstehe diese Einbrüche nicht. Dortmund hat das Topspiel-Gen, haben wir doch die letzten Wochen gesehen. Und dann solche unerklärlichen Auftritte.',
    ],
    [
      59,
      'Für uns ist es aber schön, die Tabelle ist der absolute Hammer. Ein Geschenk zu Weihnachten.',
    ],
    [
      62,
      'Ich wünsche euch schöne Feiertage. Mein Name ist Conan. Was meint ihr?',
    ],
  ],
}
