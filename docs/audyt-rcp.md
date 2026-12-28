# Audyt techniczny RCP — 28.12.2026

> Dokument historyczny sprzed migracji major. [Aktualne wyniki, testy rozliczeń i instrukcja wydania](migracje-major.md).

**Zalecam wdrożenie najpierw na środowisku testowym.** Oba projekty kompilują się i przechodzą nowe testy. Do zamknięcia pozostają integracje oraz weryfikacja historycznych rozliczeń. Nie wykonywano operacji na produkcji.

Zakres obejmuje dwa repozytoria na lokalnych gałęziach `maintenance/rcp-audit`. Punkty odniesienia to backend `6861f43` i frontend `04ed551`. Kod Python oraz konfiguracja wdrażania urządzeń pozostały poza zakresem. [Pełne zestawienie wersji, wycofanych pakietów i zgłoszeń GHSA](zaleznosci-rcp.md).

## Architektura i przebieg operacji

Nuxt 3 renderuje interfejs Vue z Nuxt UI, Pinia przechowuje stan sesji, a middleware kieruje użytkownika do ekranów dostępnych dla roli. Warstwa API korzysta z osobnego backendu Express 4. Swagger opisuje trasy, które backend odkrywa dynamicznie w modułach. Kontrolery walidują wejście przez Zod. Serwisy korzystają z PostgreSQL przez Prisma 6. Passport odtwarza konto na podstawie identyfikatora z sesji Redis. Redis przechowuje też tokeny resetu i nieprzypisane odczyty.

Odbicie wiąże pracownika, kartę, czytnik i znacznik czasu urządzenia. Kierunek wynika z typu czytnika. Raport uwzględnia zatrudnienie, przerwy, zaakceptowane urlopy, święta i wyjątki kalendarza. Korekty zbiorcze mają podgląd i zapis transakcyjny. Raporty PDF, CSV i JSON korzystają z danych miesięcznych, eksport nieobecności do XLSX korzysta z ExcelJS.

## Najważniejsze poprawki i zmiany zachowania

| Obszar | Problem i wprowadzona zmiana |
|---|---|
| Uprawnienia | Wcześniej aktywny identyfikator czytnika wystarczał na każdej trasie dopuszczającej administratora. Obecnie dostęp urządzeń jest jawny tylko dla rejestracji, czasu pracy, normy dziennej i raportu miesięcznego w module attendance. Przy zapisie z urządzenia identyfikatory nagłówka i treści muszą się zgadzać. Błąd bazy trafia do obsługi błędów Express. Restart SSH wymaga adresu z aktywnego wpisu czytnika. |
| Sesje | Usunięto domyślny sekret, logowanie sesji, użytkowników, tokenu zaproszenia i query stringów w logu czasu odpowiedzi. Odtworzenie sesji wymaga aktywnego użytkownika i nieusuniętej roli. RedisStore odświeża TTL przez touch przy resave=false. Frontend czyści sesję po 401 przy pobieraniu profilu. |
| Hasła i poczta | Zachowano PBKDF2, parametry i format zapisanych haseł. Obliczenia działają asynchronicznie, porównanie wykorzystuje timingSafeEqual. Skrypty Redis zapewniają jedno wydanie tokenu na konto w okresie 15 minut i jednokrotne zużycie przed zapisem hasła. Wyeliminowano przeglądanie wszystkich tokenów przy każdym resecie. Akceptacja zaproszenia i utworzenie użytkownika są atomowe. Szablony HTML kodują wartości wejściowe i są kopiowane do dist. |
| Czas i daty | Filtry odbić stosują przedział od północy do następnej północy w Europe/Warsaw z wyłączeniem końca. Dotyczy też granicy miesiąca. Daty kalendarzowe zatrudnienia i urlopów są traktowane jako dni UTC. Dzienny widok pobiera pojedynczą dobę zamiast 50 godzin. Ręczne dodanie odbicia odrzuca czas nieistniejący lub dwuznaczny. Odczyty urządzeń zachowują czas zdarzenia. |
| Rozliczenie | Wspólne obliczenie czasu dziennego i miesięcznego odejmuje nadwyżkę przerw. Raport pokazuje wszystkie minuty przerw, kiosk zwraca nadwyżkę zgodnie z dotychczasową semantyką. Usunięto ponowne mnożenie minut urlopu przez 60. Norma miesięczna uwzględnia zmianę etatu i przerwy w zatrudnieniu. Usunięte rekordy są pomijane. Poprawiono porównanie świąt ruchomych, zwykłą godzinę końca zmiany, kolumnę przerw w CSV i grupowanie statystyk. |
| Integralność | Wycofanie pracownika i jego kart jest transakcyjne. Zmiany etatu i grafiku zamykają poprzedni okres i zapisują nowy w jednej transakcji. Data końcowa sprzed początku oraz próba zamknięcia otwartego okresu przed jego początkiem są odrzucane. Odrzucono przypisanie karty do usuniętego pracownika. |
| Wydajność i błędy | Zastąpiono blokujące KEYS dla odczytów iteracją SCAN i porcjami MGET. Nieprzypisany odczyt dostaje TTL w tym samym żądaniu zapisu. Usunięto zbędne zapytania o grafik, poprawiono paginację i pierwszeństwo parametrów ścieżki. Produkcyjne błędy bazodanowe nie ujawniają treści zapytania w odpowiedzi. |
| Frontend | Formularze UForm mają jawny POST, ograniczający wysyłanie pól w URL przed hydratacją. Wyłączono DevTools i wymuszony tryb dev, usunięto regułę CORS dla niewykorzystywanego lokalnego /api/**. Oddzielny serwer Express zachowuje swoją konfigurację CORS. Poprawiono importy oraz obsługę kliknięć i pustej relacji pracownika. Nie zmieniano stylów. |

## Zależności i migracje

| Projekt | npm outdated przed → po | Najważniejsze zmiany |
|---|---|---|
| Backend | 24 → 13 | Express 4.22.2 → 4.22.3, Nodemailer 6.10.1 → 11.4.1, Zod 3.25.76 → 4.6.7, date-holidays 3.30.2 → 3.40.1, docxtemplater 3.68.7 → 3.72.0 |
| Frontend | 24 → 16 | Nuxt 3.17.5 → 3.21.11, Nuxt UI 3.2.0 → 3.3.7, Vue 3.5.17 → 3.5.48, Vue Router 4.5.1 → 4.6.5, Zod 3.25.67 → 4.6.7, TypeScript 5.8.3 → 5.9.3 |

Po aktualizacji wszystkie pozycje w npm outdated mają current równe wanted. Usunięto oba overrides latest. Vue i router mają jawne zakresy wersji zgodne z Nuxt 3. Dodanie unplugin 3 rozwiązało niespełniony peer unctx. Wersje odtwarzają pliki lock. Zaktualizowano typy Nodemailer do dostępnej linii 8. Zgodność potwierdzono dla użytego kodu i transportu JSON, nie dla połączenia SMTP.

W obu projektach zastosowano walidatory IPv4 i IPv6 zgodnie z [przewodnikiem Zod 4](https://zod.dev/v4/changelog). Zod 4 zaostrza też UUID i może zwrócić inne kody i treści błędów walidacji. Zachowano strukturę odpowiedzi 422. W poczcie wykorzystano [przewodnik Nodemailer 11](https://nodemailer.com/guides/upgrading-to-v11), [changelog](https://github.com/nodemailer/nodemailer/blob/master/CHANGELOG.md) i [kompilację Handlebars](https://handlebarsjs.com/api-reference/compilation.html). Zamiast adaptera Express używanego tylko do kompilacji pozostał Handlebars. Przy aktualizacji Nuxt uwzględniono [przewodnik aktualizacji](https://nuxt.com/docs/3.x/getting-started/upgrade) i [wydanie 3.21.11](https://github.com/nuxt/nuxt/releases/tag/v3.21.11).

Usunięto m.in. nieużywaną kopię SheetJS z CDN, Pino, zod-openapi, adapter poczty, Toast UI Calendar, VeeValidate i nieużywane moduły Nuxt Image i Scripts. Pozostawiono Schedule-X, ExcelJS, typy JsonValue z Prisma i biblioteki potrzebne przez konfigurację lub peer dependencies. Usunięto sześć przestarzałych middleware, niepodłączoną ścieżkę zaproszeń, zbędne importy oraz stare bloki obliczeń.

## Audyt bezpieczeństwa

| Zakres | Low | Moderate | High | Critical | Razem |
|---|---:|---:|---:|---:|---:|
| Backend przed | 0 | 9 | 13 | 3 | 25 |
| Backend po | 0 | 3 | 6 | 0 | 9 |
| Backend po, bez dev | 0 | 1 | 6 | 0 | 7 |
| Frontend przed | 4 | 17 | 43 | 6 | 70 |
| Frontend po | 0 | 14 | 6 | 0 | 20 |
| Frontend po, bez dev | 0 | 13 | 6 | 0 | 19 |

Liczby podaje npm audit dla pakietów, także zależnych od podatnej biblioteki. Nie oznaczają liczby niezależnych luk. Wynik bez dev nie stanowi analizy zawartości gotowego artefaktu Nitro. Użyto npm update i npm audit fix bez force. Nie wymuszano niezgodnych wersji zależności pośrednich.

- **Backend high** obejmuje Prisma, @prisma/config, deepmerge-ts i effect oraz ExcelJS i unzipper. W tym projekcie ExcelJS zapisuje arkusze. Nie znaleziono importu XLSX od użytkownika. Sugerowane cofnięcie do ExcelJS 1.7.0 grozi zmianą eksportu. Prisma wymaga skoordynowanej migracji klienta, generatora i konfiguracji z testami PostgreSQL.
- **Frontend high** obejmuje @unhead/vue, unhead i parse5, css-select i domutils oraz tar. Część dotyczy narzędzi budowania. Nie potwierdzono osiągalności wszystkich ścieżek z żądania HTTP. Unikać niezaufanych archiwów, HTML i SVG. Zaplanować osobną migrację Nuxt i Nuxt UI z testami SSR i porównaniem ekranów. Jawny POST ogranicza [ryzyko Nuxt UI](https://github.com/nuxt/ui/security/advisories/GHSA-gj2h-2fpw-fhv9), lecz pakiet pozostaje w audycie.
- Pozostawiono Express 4, connect-redis 8 z ioredis 5, Schedule-X 2 i dotychczasową linię PDFKit. Duże migracje tych komponentów wymagają testów routingu, sesji, kalendarza i wydruków. Wymuszenie ich bez sprawdzenia tych funkcji podniosłoby ryzyko regresji.

## Weryfikacja lokalna

Windows, Node.js 24.13.0 i npm 11.9.0. Przed zmianami backend zawierał skrypt testowy kończący się błędem bez testów, frontend nie miał skryptu testowego.

| Kontrola | Backend | Frontend |
|---|---|---|
| npm run build | OK, tsc i kopiowanie zasobów | OK, klient, SSR i Nitro |
| npm run typecheck | OK, dodatkowo --noUnusedLocals | OK, nuxt typecheck i dodatkowo vue-tsc --noEmit --noUnusedLocals |
| npm test | 14/14 w każdym z TZ Europe/Warsaw, UTC i America/New_York | 3/3 |
| npm ls --all, npm ci --dry-run, git diff --check | OK | OK |

Sprawdzono m.in. dobę 23/25 h, granicę miesiąca, poprawność dat, przerwy, odczyt offline, niezgodność identyfikatorów, brak uprawnień, ponowne odczytanie konta z sesji, TTL, PBKDF2, generowanie maila, korektę zbiorczą ze zmienionym podglądem, dzień bez etatu i urlop przy zmianie godzin. Testy serwisów podstawiają dostęp do bazy i Redis. Test poczty wykorzystuje lokalny transport JSON. Nie uruchomiono aplikacji, rzeczywistego PostgreSQL, Redis, SMTP ani SSH. Lokalny demon Docker był niedostępny. Nie wykonano testów przeglądarkowych, obciążeniowych ani porównania wydruków. Kompilacja Nuxt wymagała pobrania fontów, Rollup ostrzega o adnotacjach w Zod. Build testowy używa niedostępnego adresu API na localhost i nie nadaje się do publikacji.

## Ryzyka i warunki wydania

1. **Rozliczenia.** Porównać raporty dzienne, miesięczne, PDF, CSV i JSON dla zamkniętego miesiąca oraz miesiąca zmiany czasu. Zmiany dotyczą także ponownego generowania danych historycznych. Sprawdzić zatrudnienie w połowie miesiąca, istniejące nakładające się okresy, dni wolne, urlop i przerwy. Zatwierdzić znaczenie LATE_START oraz EARLY_END. UI wskazuje godziny zegarowe, część istniejących algorytmów używa ich jako czasu trwania i pomija minuty. Nie ujednolicano tych reguł bez danych referencyjnych. Sprawdzić listę świąt firmowych, w tym 24 grudnia, w obu mechanizmach kalendarza.
2. **Kioski.** Sprawdzić faktycznie wywoływane trasy, zgodność nagłówka i treści, powtórki offline oraz działanie urządzeń typu BOTH. Zachowano domyślne ENTRY dla BOTH. System zakłada rozliczenie w obrębie doby, nie rozwiązuje zmian nocnych ani deduplikacji ponawianych zdarzeń. Sam identyfikator czytnika pozostaje słabym potwierdzeniem tożsamości. Ograniczyć dostęp sieciowo i zaplanować uwierzytelnianie urządzeń oraz weryfikację kluczy hostów SSH. Sprawdzić dostęp do raportów innych pracowników dla czytników i kierowników.
3. **Baza.** Przetestować równoległe przypisania tej samej karty, usuwanie pracownika, zmianę etatu i akceptację zaproszenia. Transakcje Serializable mogą wymagać ponowienia po konflikcie. Brak unikalności aktywnego klucza karty i indeksów pod raporty wymaga osobnej analizy danych i planów zapytań. Nie zmieniono schematu ani nie wykonywano migracji.
4. **Redis i sesje.** Potwierdzić obsługę EVAL, SETEX, GET, DEL, EXISTS, TTL, SCAN, MGET i EXPIRE na izolowanym Redis zgodnym z konfiguracją. Skrypty używają dwóch kluczy, bez wsparcia dla różnych slotów Redis Cluster. Sprawdzić jednoczesne resety, upływ TTL, logout, odnowienie sesji i dezaktywację konta. Zużycie tokenu i zapis hasła w PostgreSQL nie są jedną transakcją. Po błędzie bazy potrzebny będzie nowy link. Poprzednie tokeny mogą działać do wygaśnięcia. Sesje po zmianie hasła wymagają osobnej polityki unieważniania. Zob. [express-session](https://expressjs.com/en/resources/middleware/session.html), [Redis Lua](https://redis.io/docs/latest/develop/programmability/eval-intro/) i [transakcje Prisma](https://www.prisma.io/docs/orm/prisma-client/queries/transactions).
5. **Konfiguracja.** Sprawdzić niepusty, silny SESSION_SECRET, parametry Redis, PostgreSQL, domenę cookie, HTTPS, zaufany reverse proxy i listę dozwolonych źródeł. W razie używania dawnego sekretu awaryjnego zmiana wyloguje użytkowników. Zweryfikować ochronę CSRF przy SameSite=None, limity prób logowania i resetów, dostęp do /docs i /metrics oraz retencję historycznych logów. Serwera dev nie wystawiać poza zaufaną sieć.
6. **Przygotowanie wersji.** W czystym środowisku testowym dla obu projektów uruchomić npm ci z zależnościami dev, w backendzie wygenerować klienta Prisma z istniejącego schematu, ponowić typecheck, testy i build. Dla Nuxt ustawić poprawny adres API i zapewnić źródło fontów. Zweryfikować certyfikat, format nadawcy, STARTTLS i załączniki w testowym SMTP. Wykonać test każdej roli, formularzy przed hydratacją, nawigacji, kalendarzy oraz komunikacji z testowym czytnikiem.
7. **Wydanie i wycofanie.** Zachować poprzednią parę artefaktów i konfigurację, wykonać kopię danych zgodnie z procedurą firmy. Najpierw uruchomić wersję testową z danymi syntetycznymi lub zanonimizowanymi. Po akceptacji monitorować 401/403/5xx, czas odpowiedzi, błędy sesji i liczbę odbić. W przypadku rozbieżności przywrócić poprzednie artefakty i sprawdzić odczyty z okresu zmiany. Nie przywracać automatycznie całej bazy ani nie czyścić Redis.
