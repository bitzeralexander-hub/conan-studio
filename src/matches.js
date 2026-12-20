import { archive } from './archive.js'
export const matches = [
  {
    id: 'fcb',
    teams: ['fcb', 'svw'],
    label: 'Bayern · Bremen',
    bg: 'munich.jpg',
    competition: 'Bundesliga',
    round: '14. Spieltag',
    home: 'Bayern München',
    away: 'Werder Bremen',
    date: '18.12.2026',
    stadium: 'Allianz Arena, München',
    score: '2:0',
    headline: 'Upamecano zieht mit Harry Kane gleich',
    summary:
      'Zum ersten Mal führt Dayot Upamecano die Bayern als Kapitän aufs Feld. In seinem 250. Bundesligaspiel köpft er das 2:0 gegen Bremen. Damit stehen er und Harry Kane vor der Winterpause bei je vier Ligatoren.',
    events: [
      {
        time: '1′',
        title: 'Premiere mit Binde',
        text: 'Upamecano führt Bayern als Kapitän an. Jonas Urbig kehrt ins Tor zurück.',
      },
      {
        time: '12′',
        title: 'Karl trifft die Latte',
        text: 'Lennart Karl verpasst die Führung um Zentimeter. Nur eine Minute später ist Werder geschlagen.',
      },
      {
        time: '13′',
        title: '1:0 durch Luis Díaz',
        text: 'Alphonso Davies findet Díaz im Strafraum. Der zieht nach innen und trifft aus 13 Metern.',
      },
      {
        time: '38′',
        title: 'Hein hält Bremen im Spiel',
        text: 'Karl Hein pariert gegen Tom Bischof. Zwei Minuten später scheitert auch Serge Gnabry an ihm.',
      },
      {
        time: '45+3′',
        title: 'Kim fast ins eigene Tor',
        text: 'Minjae Kim versucht, vor dem Tor gegen Justin Njinmah zu klären. Der Ball geht gefährlich in Richtung Urbig.',
      },
      {
        time: '66′',
        title: '2:0 durch den Kapitän',
        text: 'Bischof schlägt die Ecke von rechts an den zweiten Pfosten. Upamecano köpft aus acht Metern sein viertes Ligator der Saison.',
      },
      {
        time: '80′',
        title: 'Urbig verhindert den Anschluss',
        text: 'Ludovit Reis hat die große Chance auf das 2:1. Urbig pariert und hält die Null.',
      },
    ],
    sources: [
      {
        title: 'Bundesliga · Spielbericht und Torfolge',
        url: 'https://www.bundesliga.com/de/bundesliga/news/fc-bayern-muenchen-sv-werder-bremen-spieltag-14-spielbericht-highlights-40477',
      },
      {
        title: 'Sky Sport · Upamecanos vier Ligatore im Vergleich mit Kane',
        url: 'https://videos.sport.sky.de/fussball/artikel/fc-bayern-fuenf-erkenntnisse-nach-werder-sieg-upamecano-glaenzt-transfer-tuer-bleibt-offen/13625572/34130',
      },
      {
        title: 'Bundesliga · Upamecanos 250. Bundesligaspiel',
        url: 'https://www.bundesliga.com/de/bundesliga/news/dann-geht-es-richtig-los-bayern-gelingt-der-befreiungsschlag-40475',
      },
      {
        title: 'FC Bayern · Stimmen von Upamecano und Urbig',
        url: 'https://fcbayern.com/de/news/2026/12/die-stimmen-zum-jahresabschluss-gegen-werder-bremen',
      },
    ],
    script: `Dayot Upamecano hat diese Saison genauso viele Bundesliga-Tore wie Harry Kane. Vier!

Klar, Kane fehlt verletzt. Aber Upa ist Innenverteidiger!

Und jetzt guckt euch mal an, wann der gegen Bremen sein Tor macht.

Díaz macht nach dreizehn Minuten das eins zu null. Dann hast du als Bayern eigentlich genug Chancen, um das Ding schon vor der Pause zuzumachen.

Machst du aber nicht. Und auf einmal wird Werder mutiger.

Und genau da kommt Bischofs Ecke an den zweiten Pfosten. Upa steigt hoch. Zwei null.

Im zweihundertfünfzigsten Bundesligaspiel, zum ersten Mal als Bayern-Kapitän.

Ganz ehrlich, ich würde ihm die Binde öfter geben.

Mein Name ist Conan. Was meint ihr?`,
    comments: [
      {
        text: 'Für einen Bayern-Fan haben vor allem Urbig, Upamecano und Kim gemeinsam die drei Punkte gesichert.',
        source: 'r/fcbayern · sinngemäß',
        url: 'https://www.reddit.com/r/fcbayern/comments/1yo6pve/postmatch_thread_bayern_m%C3%BCnchen_20_werder_bremen/',
      },
      {
        text: 'Ein Zuschauer hatte vor Upamecanos Treffer schon mit einem späten Bremer Ausgleich gerechnet.',
        source: 'r/soccer · sinngemäß',
        url: 'https://www.reddit.com/r/soccer/comments/1yo643u/bayern_munich_20_werder_bremen_dayot_upamecano_67/',
      },
      {
        text: 'Ein weiterer Fan ist erleichtert über den ruhigen Spielausgang und wünscht Olise, Díaz und Davies eine längere Erholungspause.',
        source: 'r/fcbayern · sinngemäß',
        url: 'https://www.reddit.com/r/fcbayern/comments/1yo6pve/postmatch_thread_bayern_m%C3%BCnchen_20_werder_bremen/',
      },
    ],
  },
  {
    id: 'bvb',
    clip: '9sgqIC-cEO0',
    instagram: 'DhJS2fdBZzo',
    teams: ['rbl', 'bvb'],
    label: 'Leipzig · BVB',
    bg: 'leipzig.jpg',
    competition: 'Bundesliga',
    round: '14. Spieltag',
    home: 'RB Leipzig',
    away: 'Borussia Dortmund',
    date: '19.12.2026',
    stadium: 'Red Bull Arena, Leipzig',
    score: '2:0',
    headline: 'Zwei Platzverweise, kein Schuss aufs Tor',
    summary:
      'Christopher Nkunku trifft zweimal. Dortmund liegt schon vor Antons Roter Karte zurück und beendet die Partie nach Gelb-Rot für Ryerson zu neunt. Bayer Leverkusen übernimmt die Tabellenführung vor der Winterpause.',
    events: [
      {
        time: '10′',
        title: 'Nkunku trifft zum 1:0',
        text: 'Antonio Nusa spielt links mit Christoph Baumgartner Doppelpass und legt für Nkunku ab. Der schießt den Ball unter die Latte.',
      },
      {
        time: '12′',
        title: 'Fábio Silva verzieht',
        text: 'Die schnelle Antwort bleibt aus. Silvas Schuss geht über das Leipziger Tor.',
      },
      {
        time: '21′',
        title: 'Orbán kommt zum Kopfball',
        text: 'Nach einer Leipziger Ecke köpft Willi Orbán über das Tor von Alexander Meyer.',
      },
      {
        time: '36′',
        title: 'Rot für Waldemar Anton',
        text: 'Vor einer Dortmunder Ecke setzt Anton den Ellenbogen ein. Robert Schröder sieht sich die Szene am Monitor an und stellt Anton vom Platz.',
      },
      {
        time: '50′',
        title: 'Zwei Chancen für Leipzig',
        text: 'Erst schießt Brajan Gruda knapp rechts vorbei, dann verfehlt auch Nusa das Tor. Kurz darauf schießt Baumgartner aus drei Metern über das leere Tor.',
      },
      {
        time: '66′',
        title: 'Meyer hält Dortmund im Spiel',
        text: 'Gruda hat im Strafraum Zeit für den Abschluss. Meyer verhindert mit seiner Parade das zweite Gegentor.',
      },
      {
        time: '78′',
        title: 'Albert verpasst den Ausgleich',
        text: 'Der eingewechselte Mathis Albert köpft knapp über das Tor. Kurz darauf sieht Julian Ryerson nach einem Handspiel Gelb-Rot.',
      },
      {
        time: '81′',
        title: 'Nkunku macht das 2:0',
        text: 'Gegen neun Dortmunder schiebt Nkunku den Ball unter Meyer hindurch. Später vergibt Rômulo am zweiten Pfosten die Chance auf das dritte Tor.',
      },
    ],
    sources: [
      {
        title: 'Sportschau · Spielbericht und strittige Entscheidungen',
        url: 'https://www.sportschau.de/fussball/bundesliga/leipzig-spielt-mit-harmlosem-bvb-katz-und-maus,spielbericht-rb-leipzig-borussia-dortmund-116.html',
      },
      {
        title: 'Bundesliga · Video der beiden Nkunku-Tore',
        url: 'https://www.youtube.com/watch?v=x-60PtVXA_U',
      },
      {
        title: 'Bundesliga · Ausgangslage vor dem Topspiel',
        url: 'https://www.bundesliga.com/de/bundesliga/news/topspiel-rb-leipzig-borussia-dortmund-bvb-gegensatze-offensive-defensive-40436',
      },
      {
        title: 'r/soccer · Spielstatistik zu den Schüssen aufs Tor',
        url: 'https://www.reddit.com/r/soccer/comments/1yovkne/post_match_thread_rb_leipzig_20_borussia_dortmund/',
      },
    ],
    script: `Der BVB verschleudert seine eigene Meisterchance.

Und bevor wir jetzt über Antons Ellbogen und Ryersons Doppel-Crashout diskutieren, guckt euch bitte mal die zehnte Minute an.

Da spielt Nusa mit Baumgartner Doppelpass, legt ab auf Nkunku und der haut dir den Ball unters Dach.

Wie viele Dortmunder stehen da auf dem Platz? Elf!

Und wie oft hat der BVB in neunzig Minuten aufs Leipziger Tor geschossen? Kein einziges Mal.

Du kannst sogar noch froh sein, dass Baumgartner aus drei Metern übers leere Tor schießt.

Ich verstehe diese Einbrüche nicht. Dortmund hat doch das Topspiel-Gen. Haben wir die letzten Wochen gesehen.

Und jetzt überwintert Leverkusen ganz oben.

Mein Name ist Conan. Was meint ihr?`,
    comments: [
      {
        text: 'Ein BVB-Fan kritisiert, dass Leipzig die Abwehr immer wieder mit denselben langen Bällen überspielen konnte.',
        source: 'r/borussiadortmund · sinngemäß',
        url: 'https://www.reddit.com/r/borussiadortmund/comments/1yoweue/honestly_this_was_painful_to_watch/',
      },
      {
        text: 'Ein Dortmunder Anhänger fand die Mannschaft schon vor dem ersten Platzverweis chancenlos.',
        source: 'r/Bundesliga · sinngemäß',
        url: 'https://www.reddit.com/r/Bundesliga/comments/1yovjo9/rot_f%C3%BCr_waldemar_anton_leipzig_spielt_mit/',
      },
      {
        text: 'Ein Zuschauer sieht in den beiden vermeidbaren Platzverweisen den entscheidenden eigenen Fehler des BVB.',
        source: 'r/soccer · sinngemäß',
        url: 'https://www.reddit.com/r/soccer/comments/1yovkne/post_match_thread_rb_leipzig_20_borussia_dortmund/',
      },
    ],
  },
  ...archive,
]
