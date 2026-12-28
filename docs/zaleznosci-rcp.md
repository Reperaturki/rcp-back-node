# RCP — wersje i zgłoszenia bezpieczeństwa

> Stan sprzed migracji major. [Aktualne wersje, overrides i wyniki audytu](migracje-major.md).

Wersje z plików package-lock.json przed i po zmianach. Kreska w kolumnie wersji oznacza brak deklaracji bezpośredniej. Ostatnia kolumna pokazuje wyłącznie pozycje pozostałe w npm outdated. Tag latest może wskazywać starszą linię pakietu, np. dla vue-toastification. Zgłoszenia według npm audit z 28.12.2026.

### Backend

| Pakiet | Przed | Po | latest wg npm outdated |
|---|---|---|---|
| @internationalized/date | — | 3.12.4 | — |
| @prisma/client | 6.19.3 | 6.19.3 | 7.10.1 |
| @types/cors | 2.8.19 | 2.8.19 | — |
| @types/express | 5.0.6 | 5.0.6 | — |
| @types/express-session | 1.19.0 | 1.19.0 | — |
| @types/get-stream | 3.0.1 | — | — |
| @types/node | 22.19.20 | 22.20.8 | 26.6.12 |
| @types/node-statsd | 0.1.7 | 0.1.7 | — |
| @types/nodemailer | 6.4.23 | 8.0.2 | — |
| @types/nodemailer-express-handlebars | 4.0.6 | — | — |
| @types/passport | 1.0.17 | 1.0.17 | — |
| @types/passport-local | 1.0.38 | 1.0.38 | — |
| @types/pdfkit | 0.13.9 | 0.13.9 | 0.17.7 |
| @types/response-time | 2.3.9 | 2.3.9 | — |
| @types/ssh2 | 1.15.5 | 1.15.6 | — |
| @types/swagger-ui-express | 4.1.8 | 4.1.8 | — |
| and | 0.0.3 | — | — |
| connect-redis | 8.1.0 | 8.1.0 | 11.0.0 |
| cors | 2.8.6 | 2.8.6 | — |
| csv-writer | 1.6.0 | 1.6.0 | — |
| date-fns | 4.4.0 | — | — |
| date-holidays | 3.30.2 | 3.40.1 | — |
| docxtemplater | 3.68.7 | 3.72.0 | — |
| dotenv | 16.6.1 | 16.6.1 | 18.0.10 |
| exceljs | 4.4.0 | 4.4.0 | — |
| express | 4.22.2 | 4.22.3 | 5.3.0 |
| express-handlebars | 8.0.3 | — | — |
| express-prom-bundle | 8.0.0 | 8.0.0 | 9.0.0 |
| express-session | 1.19.0 | 1.19.0 | — |
| fast-glob | 3.3.3 | 3.3.3 | — |
| get-stream | 9.0.1 | — | — |
| handlebars | 4.7.9 (pośrednio) | 4.7.10 | — |
| ioredis | 5.11.1 | 5.11.1 | 6.2.0 |
| node-statsd | 0.1.1 | 0.1.1 | — |
| nodemailer | 6.10.1 | 11.4.1 | — |
| nodemailer-express-handlebars | 7.0.0 | — | — |
| nodemon | 3.1.14 | 3.1.14 | — |
| passport | 0.7.0 | 0.7.0 | — |
| passport-local | 1.0.0 | 1.0.0 | — |
| pdfkit | 0.16.0 | 0.16.0 | 0.21.0 |
| pdfkit-table | 0.1.99 | 0.1.99 | 0.2.11 |
| pino | 9.14.0 | — | — |
| pino-pretty | 13.1.3 | — | — |
| pizzip | 3.2.0 | 3.3.0 | — |
| prisma | 6.19.3 | 6.19.3 | 8.0.1 |
| prom-client | 15.1.3 | 15.1.3 | — |
| response-time | 2.3.4 | 2.3.4 | — |
| ssh2 | 1.17.0 | 1.17.0 | 2.0.0 |
| swagger-autogen | 2.23.7 | 2.23.7 | — |
| swagger-ui-express | 5.0.1 | 5.0.1 | — |
| ts-node | 10.9.2 | 10.9.2 | — |
| typescript | 5.9.3 | 5.9.3 | 7.1.2 |
| winston | 3.19.0 | 3.19.0 | — |
| winston-daily-rotate-file | 5.0.0 | 5.0.0 | — |
| xlsx | 0.20.3 | — | — |
| zod | 3.25.76 | 4.6.7 | — |
| zod-openapi | 4.2.4 | — | — |

#### Pozostałe wskazania npm audit

| Pakiet | Poziom | Źródło zgłoszenia lub zależność |
|---|---|---|
| @prisma/config | high | deepmerge-ts, effect |
| deepmerge-ts | high | [GHSA-ggr8-5vv4-36mx](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) |
| effect | high | [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) |
| exceljs | high | unzipper, uuid |
| minimatch | moderate | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) |
| nodemon | moderate | minimatch |
| prisma | high | @prisma/config |
| unzipper | high | [GHSA-2756-j7rr-9464](https://github.com/advisories/GHSA-2756-j7rr-9464) |
| uuid | moderate | [GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq) |

### Frontend

| Pakiet | Przed | Po | latest wg npm outdated |
|---|---|---|---|
| @iconify-json/heroicons | 1.2.2 | 1.2.3 | — |
| @iconify-json/lucide | 1.2.52 | 1.2.170 | — |
| @internationalized/date | 3.8.2 | 3.12.4 | — |
| @nuxt/fonts | 0.11.4 | 0.11.4 | 1.2.2 |
| @nuxt/icon | 1.14.0 | 1.15.0 | 2.6.5 |
| @nuxt/image | 1.10.0 | — | — |
| @nuxt/scripts | 0.11.8 | — | — |
| @nuxt/ui | 3.2.0 | 3.3.7 | 4.13.3 |
| @pinia/nuxt | 0.10.1 | 0.10.1 | 1.0.4 |
| @prisma/client | 6.11.1 | 6.19.3 | 7.10.1 |
| @schedule-x/calendar | 2.36.0 | 2.36.0 | 4.9.2 |
| @schedule-x/event-modal | 2.36.0 | 2.36.0 | 4.9.2 |
| @schedule-x/events-service | 2.36.0 | 2.36.0 | 4.9.2 |
| @schedule-x/theme-default | 2.36.0 | 2.36.0 | 4.9.2 |
| @schedule-x/vue | 2.34.0 | 2.34.0 | 4.1.0 |
| @toast-ui/calendar | 2.1.3 | — | — |
| @types/chartjs | 0.0.31 | — | — |
| @types/node | 22.15.33 | 22.20.8 | 26.6.12 |
| @unhead/vue | 2.0.11 | 2.1.19 | 3.5.5 |
| @vee-validate/zod | 4.15.1 | — | — |
| chart.js | 4.5.0 | 4.6.4 | — |
| date-fns | 4.1.0 | 4.4.0 | — |
| nuxt | 3.17.5 | 3.21.11 | 4.5.2 |
| typescript | 5.8.3 | 5.9.3 | 7.1.2 |
| unplugin | 2.3.5 (pośrednio) | 3.8.0 | — |
| vee-validate | 4.15.1 | — | — |
| vue | 3.5.17 (pośrednio) | 3.5.48 | — |
| vue-chartjs | 5.3.2 | 5.3.7 | — |
| vue-router | 4.5.1 (pośrednio) | 4.6.5 | 5.7.7 |
| vue-toastification | 2.0.0-rc.5 | 2.0.0-rc.5 | 1.7.14 |
| vue-tsc | — | 3.4.5 | — |
| zod | 3.25.67 | 4.6.7 | — |

#### Pozostałe wskazania npm audit

| Pakiet | Poziom | Źródło zgłoszenia lub zależność |
|---|---|---|
| @nuxt/nitro-server | moderate | [GHSA-vjh5-4x84-xrqp](https://github.com/advisories/GHSA-vjh5-4x84-xrqp), [GHSA-hf59-9xwc-2g4p](https://github.com/advisories/GHSA-hf59-9xwc-2g4p), [GHSA-f3x9-2chm-73c8](https://github.com/advisories/GHSA-f3x9-2chm-73c8), nuxt |
| @nuxt/schema | moderate | [GHSA-mjrq-cffv-q4qc](https://github.com/advisories/GHSA-mjrq-cffv-q4qc) |
| @nuxt/ui | moderate | [GHSA-gj2h-2fpw-fhv9](https://github.com/advisories/GHSA-gj2h-2fpw-fhv9) |
| @nuxt/vite-builder | moderate | [GHSA-648h-gw55-m2g7](https://github.com/advisories/GHSA-648h-gw55-m2g7), cssnano, nuxt |
| @unhead/vue | high | unhead |
| archiver | moderate | readdir-glob |
| css-select | high | css-what, domutils |
| css-what | moderate | [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4), [GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942), [GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff) |
| cssnano | moderate | cssnano-preset-default |
| cssnano-preset-default | moderate | postcss-svgo |
| domutils | high | [GHSA-42h4-gpjh-8xhf](https://github.com/advisories/GHSA-42h4-gpjh-8xhf), [GHSA-qx47-vpjg-465w](https://github.com/advisories/GHSA-qx47-vpjg-465w), [GHSA-f3vc-4w2g-4762](https://github.com/advisories/GHSA-f3vc-4w2g-4762), [GHSA-5pwf-qwq7-cwxj](https://github.com/advisories/GHSA-5pwf-qwq7-cwxj), [GHSA-pvqx-4ghw-x6gp](https://github.com/advisories/GHSA-pvqx-4ghw-x6gp), [GHSA-67qx-9g9r-35qr](https://github.com/advisories/GHSA-67qx-9g9r-35qr) |
| minimatch | moderate | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) |
| nitropack | moderate | archiver |
| nuxt | moderate | @nuxt/nitro-server, @nuxt/schema, @nuxt/vite-builder, [GHSA-vjh5-4x84-xrqp](https://github.com/advisories/GHSA-vjh5-4x84-xrqp), [GHSA-xfq5-w38q-pc2x](https://github.com/advisories/GHSA-xfq5-w38q-pc2x), [GHSA-jjm6-p2m9-9w4x](https://github.com/advisories/GHSA-jjm6-p2m9-9w4x), [GHSA-hf59-9xwc-2g4p](https://github.com/advisories/GHSA-hf59-9xwc-2g4p), [GHSA-96x6-fvhx-49hg](https://github.com/advisories/GHSA-96x6-fvhx-49hg), [GHSA-f3x9-2chm-73c8](https://github.com/advisories/GHSA-f3x9-2chm-73c8) |
| parse5 | high | [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84) |
| postcss-svgo | moderate | svgo |
| readdir-glob | moderate | minimatch |
| svgo | moderate | css-select, css-what |
| tar | high | [GHSA-25mm-r35j-6hgm](https://github.com/advisories/GHSA-25mm-r35j-6hgm), [GHSA-mhqm-9wj8-w7r4](https://github.com/advisories/GHSA-mhqm-9wj8-w7r4), [GHSA-jmj2-9c5q-vw73](https://github.com/advisories/GHSA-jmj2-9c5q-vw73), [GHSA-hqgx-p3r3-2cfg](https://github.com/advisories/GHSA-hqgx-p3r3-2cfg), [GHSA-gvrf-jx37-rjv5](https://github.com/advisories/GHSA-gvrf-jx37-rjv5), [GHSA-6wwr-g865-f46r](https://github.com/advisories/GHSA-6wwr-g865-f46r), [GHSA-4pf9-5fpx-xmr6](https://github.com/advisories/GHSA-4pf9-5fpx-xmr6), [GHSA-3wwj-8j6r-q339](https://github.com/advisories/GHSA-3wwj-8j6r-q339), [GHSA-98v3-7xjr-fg83](https://github.com/advisories/GHSA-98v3-7xjr-fg83), [GHSA-wpwg-r92p-fjjh](https://github.com/advisories/GHSA-wpwg-r92p-fjjh), [GHSA-rgjp-p5j7-w36x](https://github.com/advisories/GHSA-rgjp-p5j7-w36x), [GHSA-qv2w-fc3h-pm27](https://github.com/advisories/GHSA-qv2w-fc3h-pm27), [GHSA-p96f-8xj2-g85p](https://github.com/advisories/GHSA-p96f-8xj2-g85p), [GHSA-mpg7-vg3p-wc3m](https://github.com/advisories/GHSA-mpg7-vg3p-wc3m), [GHSA-ffhw-4r4q-5cwv](https://github.com/advisories/GHSA-ffhw-4r4q-5cwv), [GHSA-7c32-79xj-j3jp](https://github.com/advisories/GHSA-7c32-79xj-j3jp), [GHSA-72fp-85cc-g945](https://github.com/advisories/GHSA-72fp-85cc-g945), [GHSA-xm6h-2993-3ch9](https://github.com/advisories/GHSA-xm6h-2993-3ch9), [GHSA-9hmx-4f52-v64x](https://github.com/advisories/GHSA-9hmx-4f52-v64x), [GHSA-5qxq-cgm8-6j7r](https://github.com/advisories/GHSA-5qxq-cgm8-6j7r), [GHSA-343g-5v7x-x325](https://github.com/advisories/GHSA-343g-5v7x-x325), [GHSA-9239-v992-p74f](https://github.com/advisories/GHSA-9239-v992-p74f) |
| unhead | high | parse5 |
