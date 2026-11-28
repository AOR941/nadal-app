# 🎄 Nadal Tracker — Especificació Tècnica (v9.1)

Aplicació web progressiva (PWA) per a la gestió familiar de regals, despeses nadalenques, control econòmic i Calendari d'Advent. Dissenyada sota principis **Zero-Build**, **Zero-Backend**, **Zero-Knowledge** i **Privadesa Visual**.

---

## 1. Principis d'Arquitectura i Privadesa

* **Zero-Build:** HTML5, CSS3 i JavaScript natiu mitjançant **ES Modules** (`<script type="module">`), sense compiladors, *bundlers* ni dependències externes. Desplegable directament a GitHub Pages (amb *cache-busting* a `style.css?v=9.1`).
* **Zero-Backend (BYOC — Bring Your Own Cloud):** El codi públic viu al repositori `nadal-app`. Totes les dades familiars viuen en un repositori privat separat (`nadal-dades` → `dades.json`) sincronitzat via GitHub REST API.
* **Zero dades personals al codi públic:** El codi font no conté noms reals, configuracions familiars específiques ni credencials. Tota la composició familiar viatja dins `dades.json` (`config`).
* **Xifratge local de secrets (Zero-Knowledge):** Els regals marcats com a *Top Secret* (`isSecret: true`) es xifren al client (XOR sobre UTF-8 amb compatibilitat regressiva Latin-1) mitjançant el PIN personal de cada adult abans d'escriure al núvol. La sessió desbloquejada mai no es persisteix al navegador.
* **Privadesa visual a la pantalla principal:** La capçalera no mostra cap import en euros; únicament ofereix un indicador discret de percentatge (`📊 %`) i una barra fina de progrés per poder mostrar l'aplicació a tercers sense exposar dades econòmiques privades.

---

## 2. Estructura de Fitxers

```text
nadal-app/
├── index.html          # Estructura base, capçalera integrada amb 4 pestanyes i modals globals
├── style.css           # Estils unificats (7 blocs base + bloc v9.1 responsive i anti-desbordament)
├── SPEC.md             # Documentació tècnica del projecte
└── js/
    ├── main.js         # Punt d'entrada: registra les 4 vistes actives i arrenca core.init()
    ├── core.js         # Estat global, GitHub Sync, criptografia, auth ràpida, targeta compartida, finances i formulari
    ├── gifts.js        # Pestanya 1: Regals unificats (Mapa, Kanban Estat i Kanban Dia) amb Tracking i Drag & Drop
    ├── expenses.js     # Pestanya 2: Despeses Nadalenques per Categories i Kanban Estat amb Drag & Drop
    ├── advent.js       # Pestanya 3: Calendari d'Advent (24 dies), Bateria d'Idees i modal propi
    └── santallucia.js  # Pestanya 4: Vista i resum de despeses del Dinar de Santa Llúcia
```

*(Els antics mòduls `js/list.js` i `js/board.js` de versions anteriors han estat substituïts i unificats a `js/gifts.js` i `js/expenses.js`.)*

---

## 3. Navegació, Capçalera i Identificació

### Capçalera integrada (`index.html`, `style.css`, `js/core.js`)

* **Navegació unificada de 4 pestanyes:** El menú principal (`🎁 Regals`, `🎄 Despeses`, `🕯️ Advent`, `🍲 Sta. Llúcia`) s'integra dins la capçalera *smart sticky*, eliminant la barra inferior per maximitzar l'espai útil en mòbil i escriptori.
* **Resum econòmic discret:** Píndola clicable `📊 %` (amb avís visual si se supera el 100%) i barra de progrés fina a la part inferior de la capçalera. Clicar qualsevol dels dos obre el modal de Control Econòmic complet.
* **Calaix de Núvol i Eines (`#cloudDrawer`):** Desplegable compacte amb estat de sincronització, sincronització manual, configuració de GitHub/Família, generador de WhatsApp i exportació/importació JSON.
* **Interacció mòbil i escriptori:** Compte enrere nadalenc (`#xmasCountdown`), gest *swipe-down* per refrescar al mòbil i dreceres de teclat (`Esc` per tancar modals, `Ctrl/Cmd + Enter` per guardar).

### Identificació ràpida per PIN (`#unlockModal`)

* **Sense persistència de sessió:** Per privadesa, la sessió es manté només en memòria i es bloqueja automàticament en recarregar o tancar la pestanya (o manualment en 1 toc amb `🔓`).
* **Auto-desbloqueig instantani:** El modal s'obre amb el focus automàtic al camp numèric (`inputmode="numeric"`). Si el PIN escrit identifica de manera única un usuari registrat (i no és prefix d'un altre PIN més llarg), desbloqueja i entra automàticament sense clicar usuari ni prémer `Enter`.
* **Formulari complet i accés directe:** Suporta `Enter` directe, tancament amb `Esc`, xips visuals d'usuari, validació contra PINs duplicats i missatges d'error *inline* (sense `alert()`).
* **Dreceres contextuals:** Clicar una targeta bloquejada (`🎁 Sorpresa de ...`) obre el modal amb aquell usuari preseleccionat; clicar l'etiqueta d'usuari a la capçalera permet canviar d'usuari directament sense bloquejar prèviament.

---

## 4. Targeta Unificada i Formulari d'Edició

### Renderitzador compartit (`core.createCardElement`)

Totes les vistes de regals i despeses comparteixen un únic component de targeta, adaptat contextualment per no repetir dades ja visibles a la capçalera de cada columna o caixa (`boxPerson`, `isCasaAllBox`, `hideStateBadge`, `hideEvent`, `hideRound`, `hideExpenseCat`, `hideOtherHouseBadge`):

* **Netedat visual i zero soroll:** Sense imatges. Si un element no té preu, no mostra cap etiqueta buida (`? €`). Amaga `🤝 De part de` quan coincideix exclusivament amb els pares per defecte (`config.parents`) i evita duplicar-ho quan ja es mostra el badge de regal conjunt (`🤝 Conjunt amb: ...`).
* **Destinataris compactats:** Quan un regal supera els 3 destinataris, es resumeix (`Compartit (N)` o `Nom 1, Nom 2 +N`) mantenint el llistat complet al *tooltip*.
* **Indicador de Tracking:** Les targetes amb `tracking: true` mostren una icona subtil `🎯` a la cantonada superior dreta (oculta en secrets d'altres usuaris).
* **Entregues, notes i anti-desbordament:** Badges d'estat d'entrega (`🚚 Entrega`, `🚚 Arriba avui`, `⚠️ Retard`, `📦 Entrega`), previsualització de comentaris truncada a 3 línies amb protecció davant URLs llargues (`overflow-wrap: anywhere`) i accés directe a l'enllaç de compra (`🛒 Veure enllaç`).
* **Codi de colors per estat:** Diferenciació visual coherent per a `Idea`, `Decidit`, `Comprat/Delivery`, `El tenim`, `Embolicat`, `Confirmat` i `Descartat`, preservant la identitat verda a les despeses nadalenques.

### Formulari responsive (`#giftModal`)

* **Adaptació mòbil i escriptori:** Pantalla completa al mòbil (`≤768px`) i disseny a 2 columnes a l'escriptori (`≥820px`), amb capçalera i barra d'accions inferiors fixes.
* **Selectors per xips i decimals:** Destinataris i regalanters seleccionables mitjançant xips clicables agrupats per bloc familiar. El camp de preu (`#gPrice`) admet tant punts com comes decimals (`core.parseMoneyInput`).
* **Suport manual de `🎯 Tracking`:** Permet activar el seguiment sobre qualsevol regal. En regals d'altres cases (`paidByUs: false`), activar `tracking` desbloqueja els estats operatius (`Idea`, `Decidit`, `Comprat/Delivery`, `El tenim`, `Embolicat`, `Confirmat`, `Descartat`) sense sumar mai al pressupost familiar.
* **Altres funcionalitats:** Camp de data prevista d'entrega (`deliveryDate`), àrea àmplia de comentaris (`#gComments`), creació de categories de despesa al vol, duplicació d'elements (en estat `Idea`) i eliminació amb registre a `deletedIds`.

---

## 5. Funcionalitats per Mòdul

### Nucli (`js/core.js`)

* **Sincronització amb GitHub:** Lectura condicional amb `ETag` (*polling* cada 15 s sense modals oberts), control de concurrència per `SHA`, resolució automàtica de conflictes (`mergeDataObjects` per `updatedAt` i `deletedIds`) i cua *offline* (`nadalPendingSync`).
* **Configuració portable:** Persistència de credencials a `localStorage` + *cookie* de suport, i generació d'Enllaç Màgic (`#setup=...`) per configurar dispositius en un clic.
* **Control Econòmic jeràrquic (3 nivells):** Desglossament en arbre (Blocs → Persones/Subcategories → Elements individuals), separant **Gastat** (`Comprat/Delivery`, `El tenim`, `Embolicat`) de **Previst** (`Idea`, `Decidit`) i excloent `Descartat` i regals d'altres cases (`paidByUs: false`). Inclou comparativa en directe contra l'Any Passat (`lastYear`) i integració automàtica del Calendari d'Advent.
* **Compartir per WhatsApp:** Generador editable amb selecció de persones i 3 caselles combinables (Idees pendents, Nostres decidits/comprats i Confirmats d'altres cases). Exclou sempre els regals *Top Secret*.

### Pestanya Regals (`js/gifts.js`)

* **Barra superior d'una sola fila:** Selector de vista (`🗺️ Mapa`, `📋 Estat`, `📅 Dia`), botó directe `🎯 Tracking` amb comptador actiu i botó `🔍 Filtres` amb comptador i neteja ràpida (`✕`).
* **Calaix de filtres plegable:** Inclou cercador de text, selector cronològic de dia/esdeveniment, píndoles de persones amb **lògica inclusiva (`OR`)** (`config.casaMembers`, `🏠 Tots N` i desplegable de família extensa), multi-selecció d'estats (ocultant `Descartat` per defecte), filtre ràpid `🚚 En camí`, selector de qui paga (`Tot`, `🏠 Nosaltres`, `🏡 Altra casa`), opció `Amagar buides` (en mode Mapa) i ordenació contextual (`event`, `state`, `person`, `price`, `delivery`).
* **Mode Mapa (per defecte):** Organitzat en `🏠 Nucli Familiar` (columnes uniformes `minmax(0, 1fr)` incloent `🏠 Casa / Els N`), `👨‍👩‍👧‍👦 Familiars Directes`, `🌳 Altres Familiars` i secció automàtica `✨ Altres / Amics` per a destinataris fora dels blocs familiars. Separa els regals propis dels rebuts d'altres cases (`🏡 D'una altra casa (Rebrem)`) i permet reasignar destinataris amb **Drag & Drop**.
* **Mode Kanban Estat:** Columnes d'amplada fixa uniforme (`290px` en PC, `84vw` en mòbil) amb *scroll* horitzontal suau (`scroll-snap`) seguint `STATE_PROGRESS_ORDER`. El **Drag & Drop** actualitza l'estat (i ajusta `paidByUs` en entrar o sortir de `Confirmat`).
* **Mode Kanban Dia:** Columnes ordenades cronològicament per esdeveniment (amb subcapçaleres per ronda al Tió principal quan s'ordena per esdeveniment). El **Drag & Drop** mou regals entre dies i gestiona automàticament la ronda.

### Pestanya Despeses (`js/expenses.js`)

* **Resum superior:** Targeta amb totals de gastat, previst, nombre de partides, botó ràpid `+ Nova despesa` i avís creuat amb el total gestionat al Calendari d'Advent.
* **Dos modes amb Drag & Drop:**
  * **🗂️ Categories (per defecte):** Graella responsive de categories nadalenques amb subtotals de gastat/previst per bloc, accés ràpid a `+` i arrossegament per recategoritzar partides.
  * **📋 Kanban Estat:** Columnes per estat operatiu amb arrossegament per canviar l'estat de les despeses.
* **Filtres dedicats:** Cercador, selector de categoria i selector d'estat (excloent `Descartat` per defecte).

### Pestanya Advent (`js/advent.js`)

* Mòdul 100% autònom (injecta la seva pròpia vista i el modal `#adventModal`).
* Calendari de 24 dies alineat al dia de la setmana real de desembre de l'any nadalenc en curs, amb **Bateria d'Idees** (`adventPool`) per assignar o intercanviar dies i suma automàtica al pressupost de `🗓️ Calendari d'Advent`.

### Pestanya Santa Llúcia (`js/santallucia.js`)

* Resum dedicat de despeses gastades i previstes vinculades a `🍲 Dinar de Santa Llúcia` (excloent elements en estat `Descartat`), renderitzant les partides amb `core.createCardElement` i oferint accés directe per afegir noves despeses d'aquesta categoria.

---

## 6. Esquema de Dades (`dades.json`)

```json
{
  "gifts": [
    {
      "id": "string",
      "type": "gift | expense",
      "expenseCat": "string | null",
      "title": "string (xifrat si isSecret)",
      "price": "string | number (nostra aportació; xifrat si isSecret)",
      "isApprox": "boolean",
      "deliveryDate": "YYYY-MM-DD | ''",
      "url": "string (xifrat si isSecret)",
      "comments": "string (xifrat si isSecret)",
      "isSecret": "boolean",
      "paidByUs": "boolean",
      "tracking": "boolean",
      "recipients": ["string"],
      "froms": ["string"],
      "event": "string",
      "round": "string | null",
      "state": "Idea | Decidit | Comprat/Delivery | El tenim | Embolicat | Confirmat | Descartat",
      "createdBy": "string",
      "updatedAt": "timestamp"
    }
  ],
  "deletedIds": ["string"],
  "advent": {
    "1": {
      "day": 1,
      "title": "string",
      "state": "Idea | Decidit | Comprat",
      "price": "string",
      "isApprox": "boolean",
      "url": "string",
      "comments": "string",
      "updatedAt": "timestamp"
    }
  },
  "adventPool": [],
  "budgets": {},
  "lastYear": {},
  "pins": {},
  "config": {
    "parents": ["string"],
    "casaMembers": ["string"],
    "dir1Name": "string",
    "dir1Members": ["string"],
    "dir2Name": "string",
    "dir2Members": ["string"],
    "ext1Name": "string",
    "ext1Members": ["string"],
    "ext2Name": "string",
    "ext2Members": ["string"],
    "bigTioName": "string",
    "rounds": ["string"]
  },
  "lastUpdate": "string"
}
```

### Notes de compatibilitat de dades

* **Camps llegats:** El nucli manté compatibilitat de lectura amb registres antics que facin servir `recipient` (string), `from` (string) o noms antics de categories de despesa (`LEGACY_EXPENSE_CAT_MAP`).
* **Eliminació d'imatges:** El camp `image` ja no es genera ni es renderitza des de la v9.0, però els registres existents que encara el continguin al JSON continuen sent totalment compatibles.
