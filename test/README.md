# rcp-back-node · testy Vitest

Node 24.24.0, npm 11.21.3 i Vitest 5.1.2. Pliki w test/unit obejmują testy jednostkowe, w test/integration współpracę modułów. W test/setup znajduje się konfiguracja startowa. Pełny przebieg wykonuj na kopii roboczej z odizolowanymi usługami i danymi syntetycznymi. Nie używaj plików .env aplikacji ani danych rzeczywistych.

| Polecenie | Zakres |
|---|---|
| `npm run test:unit` | Same jednostki bez bazy |
| `npm run test:integration` | Integracje wewnątrz tego projektu |
| `npm test` | Jednostki i lokalne integracje |
| `npm run test:coverage` | Ten sam zestaw z V8, także przy błędach |

Po instalacji z lockfile przygotuj klienta Prisma i wykonaj build. Testy integracyjne wymagają jednorazowego PostgreSQL 16 o nazwie bazy wed i użytkowniku tester oraz Redis 7. Oba serwisy mają działać pod 127.0.0.1 w prywatnej przestrzeni sieciowej kontenerów, bez portów hosta. Schemat do pustej bazy ładuje Prisma db push. Warunki w test/setup/vitest.mjs sprawdzane są przed importem modułów. Każdy pełny przebieg wymaga świeżej bazy. Dane z poprzedniego przebiegu mogą wpłynąć na wyniki.

Plik test/setup/server.mjs uruchamia skompilowany backend dla testów sąsiedniego frontendu, tworzy syntetyczne konta i zapisuje tymczasowy plik sesji w obrębie kontenera. Oddzielny kontener dla każdej próby pary i przeglądarki. Dane są usuwane wraz z kontenerami.

Testy API uruchamiane przez Vitest używają tras TS. Testy pary używają skompilowanego loadera. Poczta, statystyki i urządzenia zewnętrzne pozostają poza rzeczywistym połączeniem. Testy dat używają Europe/Warsaw.

## Odtworzenie w przygotowanym labie

W katalogu nadrzędnym kopii znajdują się instrukcja README.md i pomocnicze skrypty infrastruktury VM. Nie wchodzą do kodu aplikacji. Polecenia npm nie tworzą kontenerów ani nie inicjują baz na własną rękę. Brak spełnionych warunków środowiskowych jest błędem konfiguracji. Nie należy zamieniać go na zaliczony lub pominięty test.

Pliki testów, konfiguracja Vitest i zależności deweloperskie służą wyłącznie do weryfikacji. Nie kopiuj katalogów test, coverage, node_modules ani wyników diagnostyki do działającej aplikacji.
