# Weihnachtsfeier 2026 – Anmeldungsverwaltung

React + TypeScript + Vite, Supabase PostgreSQL/Auth und SheetJS. Für bis zu ca. 250 Anmeldungen und mehrere Organisatoren mit einem gemeinsamen Admin-Konto. Keine realen Anmeldedaten im Projekt oder im öffentlichen Repository.

## 1. Supabase einmalig einrichten

1. Auf https://supabase.com/ ein kostenloses Projekt erstellen (EU-Region wählen, sofern verfügbar).
2. In Authentication → Providers / Sign In → E-Mail aktivieren und öffentliche Neuregistrierungen deaktivieren (Allow new users to sign up ausschalten). Je nach Dashboard-Version unterscheiden sich die Menünamen.
3. Authentication → Users → Add user → Create user. Eine von euch kontrollierte E-Mail-Adresse und ein starkes, nur intern geteiltes Passwort verwenden; E-Mail bestätigen bzw. Auto Confirm User aktivieren. In der Website heißt der Benutzer immer `admin`; diese E-Mail ist nur die technische Zuordnung. Kein Passwort in Code, GitHub oder .env eintragen! Das im Gespräch vorgeschlagene Passwort ist zu schwach und bereits geteilt; verwende ein anderes.
4. Die User UID (UUID) des angelegten Benutzers kopieren. `supabase.sql` öffnen und **beide** Vorkommen von `00000000-0000-0000-0000-000000000000` durch diese UID ersetzen. Den gesamten SQL-Text im Supabase SQL Editor ausführen. Die Row-Level-Security erlaubt ausschließlich diesem Konto Zugriff. Keine anonymen Lese- oder Schreibrechte.
5. Unter Connect / Project Settings → API Keys die Project URL und den Publishable Key (oder alten anon public Key) kopieren. **Nie** den service_role- oder Secret-Key verwenden.

## 2. Lokal in VS Code starten

Node.js 22 LTS installieren (https://nodejs.org/), ZIP entpacken, Ordner `weihnachtsfeier-tool` in VS Code öffnen. Terminal → Neues Terminal:

```bash
npm install
```

`.env.example` als `.env` kopieren. Unter macOS/Linux: `cp .env.example .env`, unter PowerShell: `Copy-Item .env.example .env`.

```dotenv
VITE_SUPABASE_URL=https://DEIN-PROJEKT.supabase.co
VITE_SUPABASE_ANON_KEY=DEIN_PUBLISHABLE_ODER_ANON_KEY
VITE_ADMIN_EMAIL=die-email-des-erstellten-admin-kontos
```

Diese drei Werte sind beim Build öffentlich sichtbar; sie sind keine geheimen Zugangsdaten. Die Datenbank schützt die Zeilen anhand der Admin-UID. Das Passwort wird nur beim Login über HTTPS an Supabase Auth übermittelt.

```bash
npm test
npm run build
npm run dev
```

Die im Terminal ausgegebene localhost-Adresse öffnen (üblicherweise http://localhost:5173). Benutzername `admin`, Passwort aus Schritt 1.

Optional: mit der Originaldatei lokal testen, ohne personenbezogene Daten in GitHub abzulegen (macOS/Linux):

```bash
TEST_XLSX='/Pfad/zu/Anmeldung zur Weihnachtsfeier 2026(1-74).xlsx' npm test
```

PowerShell: `$env:TEST_XLSX = 'C:\Pfad\Datei.xlsx'; npm test`.

## 3. Kostenlos über GitHub Pages veröffentlichen

1. Ein neues **öffentliches** Repository (GitHub Free) erstellen, z. B. `weihnachtsfeier-verwaltung`. Es enthält nur Quellcode, keine Excel-Dateien oder Passwörter. Die `.gitignore` schließt `.env`, Excel und CSV aus. Vor jedem Push überprüfen, dass keine personenbezogenen Daten enthalten sind.
2. Code inklusive `.github/workflows/deploy.yml` auf Branch `main` pushen. Beispiel im Terminal (Platzhalter anpassen):

```bash
 git init
 git add .
 git commit -m "Initiale Anmeldungsverwaltung"
 git branch -M main
 git remote add origin https://github.com/DEINNAME/DEINREPO.git
 git push -u origin main
```

3. GitHub Repository → Settings → Secrets and variables → Actions → Variables: drei Repository Variables anlegen: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ADMIN_EMAIL`. Gleiche Werte wie in `.env`, kein Passwort.
4. Settings → Pages → Build and deployment → Source: GitHub Actions.
5. Actions → Deploy GitHub Pages → Run workflow (main), falls der erste Lauf vor den Einstellungen gestartet wurde. Der Link erscheint im Deployment. Nach Änderungen einfach erneut pushen.

## Bedienung

- **Excel importieren:** Originalexport auswählen. Vorschau zeigt neue und bestehende IDs. Bestätigen. Der Import ist ausschließlich ergänzend; die ID ist Primärschlüssel. Alte IDs werden auch bei zwei gleichzeitigen Uploads nicht überschrieben. Änderungen an alten Forms-Anmeldungen werden bewusst nicht übernommen. Die Datei selbst wird nicht in der Cloud gespeichert; nur bereinigte Felder werden übertragen.
- Datumsformat TT.MM.JJJJ. Die Forms-Datei kann Excel-Datumszahlen enthalten. Die mitgelieferte Originaldatei hat intern einen fehlerhaften Dimensionsbereich A1, daher liest der Parser tatsächliche Zelladressen.
- Die acht Kürzel werden aus der Legende berechnet; die Auswahlreihenfolge ist egal. Unbekannte Kombinationen erscheinen als `?`.
- Neue Zeilen: Checkboxen aus, Betrag leer. **Bereits in einer früheren Excel-Clean-Liste gepflegte Zahlungsdaten sind nicht im Rohdatenexport enthalten und müssen initial manuell nachgetragen werden.** Der Export aus der App ist eine Sicherung/Arbeitskopie; der Rohdatenimport ist nicht für die Wiederherstellung von Zahlungsdaten konzipiert.
- Grün = bezahlt. Rot = nicht bezahlt und Anmeldung mehr als 4 Kalendertage alt. Genau 4 Tage sind noch nicht rot. Zeitbezug: Europe/Vienna. Filter „Alle älter als 4 Tage“ umfasst auch bezahlte Personen.
- Beträge in Euro mit Komma oder Punkt eintragen, Enter drücken oder Feld verlassen. Checkboxen direkt klicken. Stammdaten per „Ändern“ bearbeiten. Mail-Checkboxen sind nur Statusmarker; es werden keine E-Mails versendet.
- Spaltenüberschrift anklicken für A–Z/Z–A bzw. Zahlen/Datum; ID aufsteigend stellt ursprüngliche Anmeldereihenfolge her. Suche und Filter kombinierbar.
- Live-Aktualisierung über Supabase Realtime; alle 20 Sekunden zusätzliches Nachladen. Gleichzeitige Änderungen an verschiedenen Feldern bleiben erhalten; beim gleichen Feld gewinnt die letzte gespeicherte Änderung. Ein gemeinsames Konto ermöglicht keine personenspezifische Nachvollziehbarkeit.
- Excel-Export enthält alle Anmeldungen inklusive Zahlungsstatus. Exportdatei sicher lokal speichern, nicht auf GitHub. Regelmäßig Backups anfertigen.

## Sicherheit und Grenzen

GitHub Pages stellt die öffentliche Login-Seite bereit, jedoch keine Teilnehmerdaten. Daten werden erst nach erfolgreicher Authentifizierung geladen; SQL-RLS schützt zusätzlich die API. Test: in einem privaten Browserfenster ist nur der Login sichtbar. Im Supabase-Dashboard kontrollieren, dass keine weiteren offenen Policies für die Tabelle existieren. Nicht in gemeinsam genutzten Browsern eingeloggt bleiben. Passwort nur über einen sicheren Kanal teilen, bei Verlust ändern und Sessions widerrufen.

Die Speicherung personenbezogener Daten bei einem externen Anbieter muss durch eure Organisation freigegeben sein (DSGVO, Löschfristen, Auftragsverarbeitung, Zugriffsrechte). Das Free-Angebot kann sich ändern, Projekte können bei Inaktivität pausieren, es gibt keine garantierte Verfügbarkeit oder automatischen Backups. Für euren Umfang sind Ressourcen normalerweise ausreichend. Keine Zahlungs-/Bankkontodaten speichern, nur Betrag und Status.

## Teststatus

Die Quellstruktur, Syntax und Original-Excel-Struktur wurden überprüft. In der Erstellungsumgebung war der Zugriff auf npm nicht möglich; vollständiger Build, SheetJS-Importtest und Supabase-End-to-End-Test müssen nach Einrichtung lokal bzw. in GitHub Actions ausgeführt werden. Es wurde kein externes Projekt eingerichtet oder veröffentlicht.
