# RCP — migracje major i weryfikacja rozliczeń

28.12.2026 · frontend i backend · gałęzie `maintenance/rcp-audit`

**Nie wykryto zmiany rozliczeń względem wersji po naprawie obu regresji.** Oba projekty przeszły czystą instalację, kompilację i testy. Do decyzji przed wydaniem pozostaje pakiet tar w łańcuchu narzędzi Nuxt oraz kontrola operacyjna na środowisku testowym.

## Etapy i audyt

W każdym wierszu po zmianach podano wynik dla całego wskazanego projektu po usunięciu błędów danego etapu. Liczby npm audit dotyczą pakietów, także zależnych od podatnego pakietu. Jedna pozycja może obejmować wiele zgłoszeń GHSA. Critical wynosiło 0 na każdym etapie.

| Etap | Testy | Typecheck i build | High | Moderate | Razem |
|---|---:|---|---:|---:|---:|
| Frontend przed major | — | — | 6 | 14 | 20 |
| Nuxt, UI, Pinia, router | 3/3 | OK | 1 | 9 | 10 |
| Backend przed major | — | — | 6 | 3 | 9 |
| Prisma i PostgreSQL | 16/16 | OK | 6 | 3 | 9 |
| Express i metryki | 16/16 | OK | 6 | 3 | 9 |
| Redis i sesje | 16/16 | OK | 6 | 3 | 9 |
| Schedule-X, następnie TypeScript frontendu | 3/3 w obu przebiegach | OK | 1 | 9 | 10 |
| Eksporty, SSH, dotenv i TypeScript backendu | 17/17 | OK | 4 | 2 | 6 |
| Backend końcowy | 17/17 w każdej z 3 stref | OK | 0 | 0 | 0 |
| Frontend końcowy | 3/3 | OK | 1 | 0 | 1 |

Po `npm audit --omit=dev` backend przeszedł z 7 do 0, frontend z 19 do 1. Na obu projektach dodatkowo zweryfikowano `npm ci` z włączonymi skryptami i build w osobnych czystych katalogach bez firmowych plików .env. Kontrola git diff --check przeszła, podobnie jak backendowy typecheck z noUnusedLocals. npm nadal ostrzega o przestarzałych pośrednich glob 7 i inflight w narzędziach Swaggera. Build Nuxt zgłasza ostrzeżenie o opcji css.devSourcemap.

## Wersje zmienione względem początku etapu

| Frontend | Przed | Po |
|---|---|---|
| nuxt / @nuxt/ui | 3.21.11 / 3.3.7 | 4.7.1 / 4.13.3 |
| @nuxt/fonts / @nuxt/icon | 0.11.4 / 1.15.0 | 1.2.2 / 2.6.5 |
| @pinia/nuxt / pinia | 0.10.1 / 3.0.4 pośrednio | 1.0.4 / 4.1.1 |
| vue-router / @unhead/vue | 4.6.5 / 2.1.19 | 5.7.7 / 3.5.5 pośrednio |
| @schedule-x/calendar, event-modal, events-service, theme-default | 2.36.0 | 4.9.2 |
| @schedule-x/vue / temporal-polyfill | 2.34.0 / brak | 4.1.0 / 0.3.2 |
| @prisma/client | 6.19.3 | usunięty, lokalny typ JsonValue |
| tailwindcss | 4.3.5 pośrednio | 4.3.5 bezpośrednio |

| Backend | Przed | Po |
|---|---|---|
| prisma / @prisma/client | 6.19.3 | 7.10.1 wraz z @prisma/adapter-pg 7.10.1 |
| express | 4.22.3 | 5.3.0 |
| express-prom-bundle | 8.0.0 | 9.0.0 |
| prom-client | 15.1.3 | @prometheus-io/client 0.16.1 |
| connect-redis | 8.1.0 | 11.0.0 |
| ioredis | 5.11.1 | redis 6.4.0 |
| dotenv / ssh2 | 16.6.1 / 1.17.0 | 18.0.10 / 2.0.0 |
| exceljs | 4.4.0 | write-excel-file 4.1.23 |
| pdfkit-table / pdfkit | 0.1.99 / 0.16.0 | 0.2.11 / 0.18.0 pośrednio |
| @types/pdfkit | 0.13.9 | 0.17.7 |

Oba projekty przeszły z TypeScript 5.9.3 na 6.0.3 i z @types/node 22.20.8 na 24.19.5. Pozostałe wersje bezpośrednie nie zmieniły się.

## Zmiany i testy integracji

- [Nuxt 4](https://nuxt.com/docs/4.x/getting-started/upgrade) i [Nuxt UI 4](https://ui.nuxt.com/docs/getting-started/migration). Zachowano katalogi projektu, obsługę pustych pól formularzy i brak sesji. [Schedule-X](https://schedule-x.dev/docs/calendar/major-version-migrations) wymaga dat Temporal. Wydarzenia całodniowe zachowują daty kalendarzowe. Test SSR wykrył brak globalnego Temporal na serwerze. Początkowa data pochodzi teraz z today w Europe/Warsaw. Po poprawce Chrome z atrapą API otworzył logowanie i oba widoki kalendarza, w tym przykładowy urlop. Nie wykonano porównania wizualnego każdego ekranu.
- [Prisma 7](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7). Generator CommonJS zapisuje klienta w src/generated/prisma, konfigurację CLI przeniesiono do prisma.config.ts. Sprawdzono validate i generate. Zmiany schema.prisma dotyczą generatora i położenia adresu połączenia. Modele oraz migracje bazy pozostają bez zmian.
- [Express 5](https://expressjs.com/en/guide/migrating-5/) zachowuje rozszerzony parser parametrów zapytania. [Zmiana klienta metryk](https://github.com/jochen-schweizer/express-prom-bundle/releases) wynika z wymagań express-prom-bundle 9. Test lokalnego serwera z atrapami zarejestrował 86 tras. Sprawdzono odpowiedzi 401 dla odczytu karty i listy pustych dni bez uprawnień, 200 dla metryk i 404 dla nieznanej ścieżki.
- [connect-redis](https://github.com/tj/connect-redis/releases) wymaga klienta [node-redis](https://redis.io/docs/latest/develop/clients/nodejs/migration/). Serwer czeka na załadowanie tras i połączenie z Redis. Na lokalnym Redis 7 odczytano syntetyczną sesję w dotychczasowym formacie sess:, odświeżono TTL bez zmiany treści i usunięto sesję. Sprawdzono równoległe wystawianie i jednokrotne użycie tokenu, TTL nieznanej karty, odczyt 413 wpisów oraz powrót sesji po zerwaniu połączenia.
- SSH sprawdzono na lokalnej atrapie serwera bez wykonania poleceń systemowych. Przetestowano brak czytnika, powodzenie i komunikat błędu. Nie łączono się z urządzeniami firmy.
- [Eksport XLSX](https://gitlab.com/catamphetamine/write-excel-file) dotyczy jedynego użycia ExcelJS. Porównano nazwę arkusza, tekst i format 27 pól na danych syntetycznych, w tym polskie znaki i wartość zaczynającą się od znaku równości. Dwie końcowe puste kolumny zawierają komórki z formatem tekstowym bez wartości zamiast pustych ciągów znaków. Wymagany test importu do testowej Optimy.
- [pdfkit-table](https://www.npmjs.com/package/pdfkit-table) zmienił wyliczanie odstępów i łamanie stron. Generowanie oczekuje na ukończenie tabel. Poprawiono odstępy po wykryciu podziału na dwie strony. Wszystkie 1 033 raporty i 1 033 listy obecności wygenerowały się jako jednostronicowe PDF. W 4 parach raportów porównano wyodrębniony tekst po normalizacji białych znaków oraz liczbę stron. Współrzędne tekstu różnią się. W obu wydrukach zbiorczych za grudzień było 51 stron na 50 aktywnych osób. Dotychczasowy kod dodaje stronę również po ostatnim pracowniku.

## Rozliczenia

Punktem odniesienia są zapisane wyniki po naprawieniu limitu dla etatu 0 h i obsługi zakończonych etatów, przed migracjami major. Użyto tej samej spseudonimizowanej kopii zweryfikowanej SHA-256, lokalnego PostgreSQL 16 oraz skompilowanych usług nowego backendu. Do testu załadowano 10 tabel potrzebnych do rozliczeń. Badanie nie obejmowało zapisów na pełnej bazie, kont ani produkcyjnych usług.

| Porównanie | Liczba | Różnice |
|---|---:|---:|
| Raport i plan miesięczny w Europe/Warsaw | 1 386 | 0 |
| Raport i plan miesięczny w UTC | 1 386 | 0 |
| Symulacja zamknięcia grudnia na 02.01.2027 | 66 | 0 |
| Normy dzienne oraz wyniki kiosku dla dni z odczytami | 30 762 pary osoba–dzień | 0 |
| Eksporty CSV i JSON porównane skrótami zawartości | 2 066 | 0 |

Zakres obejmuje 66 osób, 21 miesięcy od kwietnia 2025 do grudnia 2026, 31 240 odbić i zegar 28.12.2026 07:06:09 UTC. Porównano wszystkie pola i odpowiedzi błędów. Zachowano 1 033 raporty i 353 przypadki bez raportu. Sprawdzono sumy 30 756 wierszy. Spośród 13 702 porównań z kioskiem dwie rozbieżności nadal odpowiadają regule limitu w otwartym miesiącu. Spójność względem wersji bazowej nie rozstrzyga poprawności danych kadrowych.

## Bezpieczeństwo i decyzje wersji

- Backend ma trzy ograniczone overrides. Prisma CLI używa mysql2 3.27.0, @prisma/config używa effect 3.22.6, a nodemon używa minimatch 11.0.28. Zastępują wersje objęte zgłoszeniami [mysql2](https://github.com/advisories/GHSA-f763-mv98-7rv9), [effect](https://github.com/advisories/GHSA-7589-6fvf-x4pw) i [minimatch](https://github.com/advisories/GHSA-g3hv-75wg-m249). Zweryfikowano CLI Prisma i rozpoznawanie źródeł TypeScript przez nodemon. Aplikacja używa PostgreSQL. Nie testowano połączeń MySQL.
- Frontend ogranicza minimatch 11.0.28 do readdir-glob. Zweryfikowano wyszukiwanie i pomijanie plików. Przy aktualizacji pakietów nadrzędnych należy sprawdzić, czy można usunąć poszczególne overrides.
- Pozostał **tar 7.5.24 high** przez nitropack → @vercel/nft → @mapbox/node-pre-gyp. Zgłoszenia dotyczą m.in. [rozpakowywania archiwów](https://github.com/advisories/GHSA-mhqm-9wj8-w7r4). Wymuszenie [tar 8](https://github.com/isaacs/node-tar/blob/main/CHANGELOG.md) złamałoby oczekiwane API strumieni Node i callbacków. Nie znaleziono osobnego pakietu tar w sprawdzonym .output/server/node_modules. Nie stanowi to dowodu braku ryzyka. Budować w izolacji, nie przetwarzać niezaufanych archiwów, wdrażać sam artefakt .output i powtórzyć audyt po aktualizacji zależności nadrzędnej.
- Zostawiono zgodną parę Prisma CLI i klienta 7.10.1. Rejestr wskazywał CLI 8.0.1 bez odpowiadającego klienta. [TypeScript 6](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html) zachowuje zgodność z narzędziami projektu. Izolowana próba 7.1.2 zakończyła się błędem fileExists w ts-node 10.9.2 oraz brakiem eksportu ./lib/tsc w vue-tsc 3.4.5. Typy Node odpowiadają testowanej linii 24. Schedule-X wymaga dokładnie temporal-polyfill 0.3.2. Tag latest vue-toastification wskazuje starszą linię 1.7.14.

## Przed wydaniem

1. Użyć wspieranego Node. Testy wykonano na Node 24.24.0 z npm 11.9.0. Lokalny systemowy 24.13.0 nie spełnia wymagań Nuxt 4.7.1. Sprawdzić również interpreter procesu PM2. Zachować poprzednie artefakty i lockfile do wycofania.
2. W czystych katalogach obu repozytoriów uruchomić `npm ci` z narzędziami deweloperskimi. W backendzie przed samym typecheck lub testami wykonać `npm run prisma:generate`. Build i dev generują klienta automatycznie. Sprawdzić `npm run typecheck`, `npm test`, `npm run build` oraz `npm audit`. Ten etap nie wymaga migracji SQL ani czyszczenia Redis.
3. Na środowisku testowym zweryfikować DATABASE_URL, schemat, SSL i pulę połączeń adaptera pg. Zachować REDIS_URL, numer bazy Redis, SESSION_SECRET i ustawienia ciasteczek. Sprawdzić aktywne sesje po przełączeniu wersji, logowanie i role, odczyt offline, rzeczywisty model kiosku, przesyłanie wiadomości oraz nazwy metryk w monitoringu. Sprawdzić adres API z końcowym ukośnikiem i skonfigurować go dla docelowego środowiska.
4. Przetestować wydruki, import XLSX w testowej Optimie i krytyczne formularze. Przed naliczeniem płac potwierdzić z kadrami archiwalne etaty, kalendarz 24.12.2026 i wcześniej wskazane niespójności danych. Nie modyfikowano danych kadrowych.
5. Przy różnicach w raportach, błędach sesji lub rejestracji czasu wycofać oba artefakty do poprzedniego kompletu i zachować dzienniki. Nie wykonywano pushowania, wdrożenia ani migracji produkcyjnych.
