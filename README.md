# Conan Studio

[Web-App öffnen](https://bitzeralexander-hub.github.io/conan-studio/)

Mobiles Studio mit fünf Partien aus Bundesliga, DFB-Pokal und Champions League. Bayern gegen Bremen und Leipzig gegen Dortmund enthalten redaktionelle Skripte, gekürzte und sprachlich bereinigte Creator-Transkripte, Schlüsselszenen, Fanreaktionen und verlinkte Berichte. Die Berichte sind eine Momentaufnahme. Es gibt keinen Live-Feed und keine vorinstallierten TV-Kommentare.

## Spiel wechseln

Oben die aktuelle Paarung aufklappen. Die Liste ist nach Datum sortiert. Die Auswahl wechselt auch im Skript und im Transkript. Die Adressen mit `?game=prag`, `?game=pokal` oder `?game=bayer` öffnen die neuen Dashboards. Mit `?take=` statt `?game=` startet direkt die Kameraansicht.

Die drei zusätzlichen Skriptentwürfe basieren auf den sichtbaren Instagram-Ausschnitten und den verlinkten Spielberichten. Das Transkript enthält nur die im Mitschnitt vorhandenen, sprachlich bereinigten Passagen. Für Prag ist das 1:55 bis 2:12, für Frankfurt 2:24 bis 2:38 und für Leverkusen 2:53 bis 3:02. Der Short-Link führt zum jeweiligen YouTube-Beitrag von Conan. Die Bilder stammen aus den Spielberichten der Sportschau, der Eintracht und des BVB. Für eine Veröffentlichung sind die Nutzungsrechte separat zu prüfen.

## Ein Spiel verarbeiten

1. Spiel wählen. In Chrome am Computer unter Import die eigene Datei öffnen oder eine freigegebene Quelle mit Ton teilen. Für die Videoaufnahme Speicher einplanen, bei 90 Minuten ungefähr 1 GB. Den Computer am Strom lassen, Ruhezustand vermeiden und den Tab geöffnet halten.
2. Aufnahme stoppen und lokal sichern. Die Aufnahme geht beim Schließen verloren. Danach transkribieren. Das mehrsprachige Whisper-Modell wird beim ersten Start von Hugging Face geladen. Die Verarbeitung erfolgt im Browser in 26-Sekunden-Abschnitten. Bei einer langen Partie ist ein Computer empfehlenswert. Das Modell trennt keine einzelnen Sprecher. Namen, Zeiten und abgeschnittene Wörter an Abschnittsgrenzen prüfen.
3. Transkript übernehmen und per Download als TXT sichern. Für das iPhone per AirDrop übertragen, in Safari dasselbe Spiel auswählen und die TXT-Datei importieren. VTT und SRT funktionieren ebenfalls. Es gibt keine automatische Synchronisierung.
4. Über Suchfeld und Stichwortfilter die Passagen wählen. Das Plus setzt sie vor die Schlussfrage. Mit der Skriptansicht kürzen oder umformulieren. Die Vorschau schätzt die Dauer mit 155 Wörtern pro Minute.
5. Am Mac „iPhone verbinden“ wählen und mit der iPhone-Kamera den QR-Code scannen. Der Prompter läuft auf dem Mac und folgt im Modus „Stimme“ dem iPhone-Mikrofon. Für die separate Aufnahme ohne Mac am Smartphone „Mit Mac verbinden“ und dann „Ohne Mac aufnehmen“ wählen. Beide Wege verlangen die Rückkamera. Nach dem Stopp den Take speichern oder teilen. Die Bedienelemente und der Text erscheinen nicht im Video.
6. Über das Teilen-Menü in Safari lässt sich das Studio zum Home-Bildschirm hinzufügen.

## Entwicklung

Node 24. Nach npm ci mit npm run dev starten. npm run build erstellt dist. Die Tests setzen lokal Google Chrome und Playwright-WebKit voraus. Mit npx playwright install webkit und npm test ausführen. Für einen Test der öffentlichen Version STUDIO_URL auf die obige URL mit abschließendem Schrägstrich setzen.

Das Deployment erfolgt nach dem Commit über bash scripts/deploy.sh. Das Skript publiziert nur den Inhalt von dist auf gh-pages. Die Quellen liegen auf main. Keine Produktionsmedien oder persönlichen Einstellungen in public ablegen.

## Nachweise

Die Berichte und Diskussionen sind pro Spiel verlinkt. Archivbilder der Stadien und Lizenzhinweise stehen unter Info. Wappen von Wikimedia Commons (FC Bayern und Werder) und FotMob (Leipzig, Dortmund, Frankfurt, Leverkusen und Slavia Prag).

## Regie im Prompter

Mit ?take=fcb oder ?take=bvb startet die jeweilige Kameraansicht direkt. Die Lesespur liegt quer über der Vorschau. Die Kameraansicht lädt für den Modus Stimme das deutsche Vosk-Modell (44 MiB). Das Mikrofon liefert Ton an die Aufnahme und die lokale Erkennung. Teilhypothesen werden mit dem Skript abgeglichen. Die Spielernamen der beiden Spiele lösen Porträts aus, sobald sie erkannt werden. Bei undeutlichen Namen oder freier Rede sind Verzögerungen und Fehlzuordnungen möglich. Der Schalter oben wechselt zu festem Tempo, auch während das Modell lädt. Ohne Kamera läuft die Probe zeitgesteuert. Während der Aufnahme lässt sich der Lesepunkt durch Antippen eines sichtbaren Wortes ändern. Die Kamera und die Grafiken werden auf einer gemeinsamen 1080 × 1920 Zeichenfläche kombiniert. Der Lesetext bleibt separat. Browser ohne captureStream zeigen vor der Aufnahme einen Hinweis auf die reine Kameradatei.

Die Spielerporträts stammen aus dem transparenten FotMob-Bestand (images.fotmob.com/image_resources/playerimages, ID im Dateinamen). Standbilder sind Ausschnitte der bestehenden Fassungen V9 und V10. Bayern-Bilder von Getty Images und imago über den FC Bayern sowie Das Erste/Sportschau. Leipzig-Bilder aus dem bisherigen Instagram-Beitrag. Vor Veröffentlichung der Videos die jeweiligen Bildrechte klären.


## Lokale Spracherkennung

Vosk Browser von Ciaran O’Reilly und vosk-model-small-de-0.15 von Alpha Cephei Inc., Apache 2.0. Das unveränderte Modell aus https://alphacephei.com/vosk/models/vosk-model-small-de-0.15.zip ist für den Browser als tar.gz neu verpackt. Lizenz in public/Vosk-LICENSE.txt und im Modellarchiv. Keine Übertragung von Sprachdaten an einen Erkennungsdienst.

## iPhone als WLAN-Kamera

1. Am Mac das Studio in Chrome öffnen und „iPhone verbinden“ wählen. Die Direktlinks mit `?take=fcb` und `?take=bvb` öffnen die Kopplung sofort.
2. Im selben WLAN innerhalb von fünf Minuten den Code scannen, in Safari öffnen und Kamera und Mikrofon erlauben. Das iPhone hochkant mit der Rückkamera zum Sprecher aufstellen. Safari offen lassen.
3. Am Mac den Ausschnitt prüfen, „Stimme“ oder „Tempo“ wählen und die Aufnahme starten. Die Vorschau zeigt das Bild seitenrichtig. Nach dem Stopp die Datei am Mac sichern. „Erneut“ verwendet dieselbe Verbindung. Mit dem Schließen des Prompters wird die Verbindung getrennt.

Die Desktopansicht fordert für den Prompter keine Mac-Kamera an. Bild und Ton gehen per WebRTC direkt zum Mac. Die Aufnahmequalität hängt auch von WLAN und Browser ab. Wenn die Verbindung abbricht, beendet das Studio die Aufnahme und bietet die bis dahin vorhandenen Daten zum Speichern an. Bei Problemen Gastnetz, Geräteisolation und VPN prüfen und einen neuen Code erzeugen.

Die öffentliche Version lädt die App über GitHub Pages. Für die Kopplung übermittelt sie verschlüsselte Sitzungsbeschreibungen über EMQX oder beim erneuten Versuch HiveMQ. Die Dienste sehen Verbindungsmetadaten wie IP-Adressen. Der Schlüssel steht im QR-Code. Diesen nur mit der vorgesehenen Kamera teilen.

Für einen rein lokalen Betrieb bei bereits auf beiden Geräten vertrauenswürdig eingerichtetem mkcert zuerst `npm run build` und dann `npm run wifi` ausführen. Die ausgegebene HTTPS-Adresse am Mac öffnen und den Prozess laufen lassen. Der Server bindet an die private IPv4-Adresse von en0 (anpassbar mit WIFI_INTERFACE) auf Port 8743. Der lokale Modus verwendet den Mac auch für die Kopplung. Bei Zertifikatswarnungen die öffentliche Version verwenden.

Den Kopplungstest mit `WIFI_URL=https://<WLAN-IP>:8743/ npx playwright test wifi.spec.js` ausführen. Ohne WIFI_URL verwendet der Test die gebaute App und den öffentlichen Kopplungsdienst.

Wenn die automatische Erkennung scheitert, am Mac die eigene private WLAN-Adresse als Fragment ergänzen, etwa `?take=fcb#lan=192.168.1.25`. Die Adresse wird in der verschlüsselten Antwort als zusätzliche direkte Verbindungsmöglichkeit angeboten. Das Fragment wird beim HTTP-Aufruf nicht an GitHub gesendet. Bei einem Wechsel des WLANs die Adresse prüfen. Für den Test mit simuliertem WebKit-Sender die Variablen WIFI_WEBKIT=1 und WIFI_IP entsprechend setzen.

## Bilder platzieren

Im Dashboard unter „Bilder platzieren“ ein Motiv auswählen und im Hochformat mit Maus, Finger oder Pfeiltasten bewegen. Standbilder bleiben bildschirmbreit. „Sichern“ speichert die Positionen pro Spiel im aktuellen Browser. Bei der WLAN-Aufnahme ist das der Browser am Mac.

Für neue Aufnahmen bietet „Dein Take“ in kompatiblen Browsern zusätzlich „Bilder bearbeiten“. Das Studio nimmt dafür parallel das Kamerabild mit Ton ohne Einblendungen im Arbeitsspeicher auf. Diese Spur und die Zeiten der Einblendungen bleiben nur bis zum Schließen oder Wiederholen des Takes erhalten. Die Bearbeitung setzt eine zweite funktionierende Aufnahme und WebCodecs voraus. Empfohlen wird Chrome am Mac.

Ein Bild auswählen, im Video verschieben oder den grünen Balken zeitlich versetzen. Die Länge bleibt gleich. Bei Überlappungen ist das zuletzt verschobene Bild sichtbar. „Übernehmen“ rendert die geänderte MP4 lokal aus der Kameraspur. Danach den Take herunterladen. Bei einem fehlgeschlagenen Export bleibt die vorige Version erhalten. Bereits heruntergeladene Videos lassen sich nicht in Einzelbilder und Kameraspur aufteilen.

## Schnitt per Text

Nach einer neuen Aufnahme oder nach der Bildbearbeitung unter „Dein Take“ die Funktion „Per Text bearbeiten“ öffnen. Bild wählen, einen Änderungswunsch eingeben und „Testen“ drücken. Die stumme Vorschau zeigt die Änderung. „Rückgängig“ stellt den vorigen Stand im Dialog wieder her. „Übernehmen“ rendert die MP4 erneut aus der ursprünglichen Kameraaufnahme mit Ton. Danach herunterladen.

Das Studio interpretiert lokal kurze deutsche Befehle zu einzelnen Bildern oder allen Einblendungen. Beispiele sind „Upamecano 15 % größer und höher“, „Kane 0,2 s später“, „Alle Bilder 0,1 s einblenden und 0,5 s ausblenden“, „Mehr Zoom“, „Ken Burns aus“ und „Kane entfernen“. Pro Eingabe ein Motiv oder die gesamte Bildfolge. Bei mehreren Vorkommen eines Namens gilt ein namentlicher Befehl für alle Vorkommen. Für nur eine Einblendung die Miniatur auswählen und den Namen weglassen. Freie KI-Videogenerierung und Änderungen am gesprochenen Ton sind nicht enthalten. Die Eingaben bleiben im Browser.

Die Standardblenden dauern 0,15 und 0,25 Sekunden. Der Zoom nähert sich langsam 5,5 Prozent. Bei reduzierter Bewegung im Betriebssystem bleiben Zoom und vertikale Bewegung aus. Die Referenzen sind auf den Spielseiten verlinkt. Das Layout orientiert sich an Conans Instagram-Reels, die Blenden sind bewusst weicher gewählt.
