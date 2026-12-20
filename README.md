# Conan Studio

[Web-App öffnen](https://bitzeralexander-hub.github.io/conan-studio/)

Mobiler Prototyp für den 14. Bundesliga-Spieltag 2026/27. Bayern gegen Bremen und Leipzig gegen Dortmund enthalten redaktionelle Skripte, gekürzte und sprachlich bereinigte Creator-Transkripte, Schlüsselszenen, Fanreaktionen und verlinkte Berichte. Die Berichte sind eine Momentaufnahme. Es gibt keinen Live-Feed und keine vorinstallierten TV-Kommentare.

## Ein Spiel verarbeiten

1. Spiel wählen. In Chrome am Computer unter Import die eigene Datei öffnen oder eine freigegebene Quelle mit Ton teilen. Für die Videoaufnahme Speicher einplanen, bei 90 Minuten ungefähr 1 GB. Den Computer am Strom lassen, Ruhezustand vermeiden und den Tab geöffnet halten.
2. Aufnahme stoppen und lokal sichern. Die Aufnahme geht beim Schließen verloren. Danach transkribieren. Das mehrsprachige Whisper-Modell wird beim ersten Start von Hugging Face geladen. Die Verarbeitung erfolgt im Browser in 26-Sekunden-Abschnitten. Bei einer langen Partie ist ein Computer empfehlenswert. Das Modell trennt keine einzelnen Sprecher. Namen, Zeiten und abgeschnittene Wörter an Abschnittsgrenzen prüfen.
3. Transkript übernehmen und per Download als TXT sichern. Für das iPhone per AirDrop übertragen, in Safari dasselbe Spiel auswählen und die TXT-Datei importieren. VTT und SRT funktionieren ebenfalls. Es gibt keine automatische Synchronisierung.
4. Über Suchfeld und Stichwortfilter die Passagen wählen. Das Plus setzt sie vor die Schlussfrage. Mit der Skriptansicht kürzen oder umformulieren. Die Vorschau schätzt die Dauer mit 155 Wörtern pro Minute.
5. In Safari den Prompter öffnen und Zugriff erlauben. Innerhalb des Countdowns ausrichten. Tempo und Größe anpassen. Die Markierung läuft zeitgesteuert. Nach dem Stopp den Take speichern oder teilen. Die Bedienelemente und der Text erscheinen nicht im Video.
6. Über das Teilen-Menü in Safari lässt sich das Studio zum Home-Bildschirm hinzufügen.

## Entwicklung

Node 24. Nach npm ci mit npm run dev starten. npm run build erstellt dist. Die Tests setzen lokal Google Chrome und Playwright-WebKit voraus. Mit npx playwright install webkit und npm test ausführen. Für einen Test der öffentlichen Version STUDIO_URL auf die obige URL mit abschließendem Schrägstrich setzen.

Das Deployment erfolgt nach dem Commit über bash scripts/deploy.sh. Das Skript publiziert nur den Inhalt von dist auf gh-pages. Die Quellen liegen auf main. Keine Produktionsmedien oder persönlichen Einstellungen in public ablegen.

## Nachweise

Die Berichte und Diskussionen sind pro Spiel verlinkt. Archivbilder der Stadien und Lizenzhinweise stehen unter Info. Wappen von Wikimedia Commons (FC Bayern und Werder) und FotMob (RB Leipzig und BVB).

## Regie im Prompter

Mit ?take=fcb oder ?take=bvb startet die jeweilige Kameraansicht direkt. Die Lesespur liegt quer über der Vorschau. Die Kameraansicht lädt für den Modus Stimme das deutsche Vosk-Modell (44 MiB). Das Mikrofon liefert Ton an die Aufnahme und die lokale Erkennung. Teilhypothesen werden mit dem Skript abgeglichen. Die Spielernamen der beiden Spiele lösen Porträts aus, sobald sie erkannt werden. Bei undeutlichen Namen oder freier Rede sind Verzögerungen und Fehlzuordnungen möglich. Der Schalter oben wechselt zu festem Tempo, auch während das Modell lädt. Ohne Kamera läuft die Probe zeitgesteuert. Während der Aufnahme lässt sich der Lesepunkt durch Antippen eines sichtbaren Wortes ändern. Die Kamera und die Grafiken werden auf einer gemeinsamen 1080 × 1920 Zeichenfläche kombiniert. Der Lesetext bleibt separat. Browser ohne captureStream zeigen vor der Aufnahme einen Hinweis auf die reine Kameradatei.

Die Spielerporträts stammen aus dem transparenten FotMob-Bestand (images.fotmob.com/image_resources/playerimages, ID im Dateinamen). Standbilder sind Ausschnitte der bestehenden Fassungen V9 und V10. Bayern-Bilder von Getty Images und imago über den FC Bayern sowie Das Erste/Sportschau. Leipzig-Bilder aus dem bisherigen Instagram-Beitrag. Vor Veröffentlichung der Videos die jeweiligen Bildrechte klären.


## Lokale Spracherkennung

Vosk Browser von Ciaran O’Reilly und vosk-model-small-de-0.15 von Alpha Cephei Inc., Apache 2.0. Das unveränderte Modell aus https://alphacephei.com/vosk/models/vosk-model-small-de-0.15.zip ist für den Browser als tar.gz neu verpackt. Lizenz in public/Vosk-LICENSE.txt und im Modellarchiv. Keine Übertragung von Sprachdaten an einen Erkennungsdienst.
