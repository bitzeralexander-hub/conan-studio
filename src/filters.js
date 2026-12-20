// Keyword signals only. The actual match facts are sourced separately.
export const topics = {
  Alle: /./,
  Tore: /\b(?:tor|treffer|führung|ausgleich|doppelpack|anschluss|trifft|[0-9]+:[0-9]+|(?:eins|zwei|drei) zu (?:null|eins|zwei))\b/i,
  Chancen:
    /chance|kopfball|pfosten|latte|pariert|parade|gehalten|schuss|schüsse|verpasst|knapp vorbei/i,
  Strittig:
    /karte|gelb|rot\b|foul|elfer|elfmeter|abseits|handspiel|schiedsrichter|platzverweis|\bVAR\b/i,
}
