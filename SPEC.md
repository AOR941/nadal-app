# Nadal Tracker — Especificació Tècnica i Funcional (v9.3)

Aplicació web progressiva i modular per a la planificació integral de Nadal en família: gestió de regals amb protecció anti-espòilers, control de despeses i pressupostos, calendari d'Advent i planificació completa del Dinar de Santa Llúcia.

---

## 1. Principis d'Arquitectura

* **Zero-Build (Vanilla ES Modules):** Execució nativa al navegador mitjançant HTML5, CSS3 i JavaScript modular (`type="module"`), sense empaquetadors, transpiladors ni dependències externes de tercers.
* **Zero-Backend i Persistència Híbrida:** Estat de treball immediat a `localStorage` combinat amb sincronització bidireccional contra un fitxer `dades.json` allotjat en un repositori privat de GitHub mitjançant la GitHub REST API i un *Personal Access Token* (PAT) desat només al dispositiu local.
* **Zero-Knowledge al Codi Públic:** Cap nom propi, comerç habitual, PIN familiar, token ni dada econòmica real resideix al codi font ni a la documentació pública. Tota la informació personal s'emmagatzema exclusivament al `dades.json` privat de l'usuari.
* **Autonomia Modular:** Cada vista principal gestiona el seu propi estat d'interfície, modals contextuals i lògica de domini, comunicant-se amb el nucli (`js/core.js`) a través de punts d'extensió ben definits.

---

## 2. Estructura de Fitxers

| Fitxer | Responsabilitat principal |
| :--- | :--- |
| `index.html` | Estructura base del DOM, capçalera intel·ligent, barra de navegació principal, contenidors de secció, modals globals i control de *cache-busting* (`?v=9.3`). |
| `style.css` | Sistema de disseny visual, variables CSS corporatives, graelles adaptatives PC/mòbil, targetes, modals a pantalla completa en mòbil i regles anti-desbordament. |
| `js/main.js` | Punt d'entrada de l'aplicació: inicialitza el nucli, registra les 4 vistes modulars i exposa `window.app` per als manejadors d'esdeveniments del DOM. |
| `js/core.js` | Estat central (`core.data`), sincronització i fusió amb GitHub, sistema de privadesa per PIN, arbre del Control Econòmic global i utilitats transversals. |
| `js/gifts.js` | Mòdul de Regals: vista agrupada per destinatari, tauler Kanban per estat, regals compartits, filtres multicriteri i exportació de llistes en text. |
| `js/expenses.js` | Mòdul de Despeses Nadalenques: agrupació per categories, Kanban d'estats i targetes d'enllaç sincronitzades amb *Advent* i *Santa Llúcia*. |
| `js/advent.js` | Mòdul de Calendari d'Advent: graella dels 24 dies, cistell d'idees pendents d'assignar (`adventPool`) i resum econòmic propi. |
| `js/santallucia.js` | Mòdul del Dinar de Santa Llúcia: assistents i cens històric, compres escalades, logística/parament, escandall anti-duplicació, repartiment i exportació nativa `.xlsx`. |
| `SPEC.md` | Documentació tècnica i funcional de referència del projecte. |

---

## 3. Model Global de Dades (`dades.json`) i Concurrència

### 3.1. Estructura d'alt nivell

```json
{
  "gifts": [],
  "deletedIds": [],
  "advent": {},
  "adventPool": [],
  "santaLlucia": {},
  "budgets": {},
  "lastYear": {},
  "pins": {},
  "config": {},
  "lastUpdate": "DD/MM/YYYY, HH:MM:SS"
}
```

### 3.2. Fusió multi-dispositiu (`mergeDataObjects`)

Quan un dispositiu té canvis locals pendents de pujar i descarrega novetats remotes de GitHub, el nucli executa una fusió determinista sense pèrdua de dades:

1. **Propagació d'esborrats (`deletedIds`):** Es calcula la unió dels identificadors eliminats en local i en remot. Qualsevol entitat present en aquest conjunt s'exclou de totes les col·leccions.
2. **Resolució per marca temporal (`updatedAt`):** Per a cada col·lecció indexada per `id` (`gifts`, `adventPool` i les sub-col·leccions de `santaLlucia`), preval la versió amb `updatedAt` més recent:
   $$\text{winner}(x_{\text{rem}}, x_{\text{loc}}) = \begin{cases} x_{\text{loc}} & \text{si } x_{\text{loc}}.\text{updatedAt} \ge x_{\text{rem}}.\text{updatedAt} \\ x_{\text{rem}} & \text{altrament} \end{cases}$$
3. **Delegació modular:** `core.mergeDataObjects()` delega la fusió interna del bloc `santaLlucia` a `santaLluciaView.mergeData()`, mantenint el nucli desacoblat de l'estructura interna del mòdul.

---

## 4. Funcionalitats del Nucli i Mòduls Generals

### 4.1. Seguretat Anti-Espòilers i Vista Familiar (`js/core.js`)
* **Vista Familiar (per defecte):** Oculta títols, preus i comentaris dels regals sensibles o dirigits a membres protegits per evitar espòilers accidentals en pantalles compartides.
* **Desbloqueig per Perfil (PIN):** Permet desbloquejar temporalment la sessió per a un usuari concret o amb visió completa, adaptant la visibilitat de preus i detalls segons els permisos actius.

### 4.2. Control Econòmic Global (`computeEconomicTree`)
* Agrega en temps real tres grans blocs pressupostaris: **Regals**, **Despeses Nadalenques** i el detall de cada partida amb comparativa respecte al pressupost assignat (`budgets`) i la despesa de l'any anterior (`lastYear`).
* Integra automàticament els imports reals i previstos dels mòduls autònoms (*Calendari d'Advent* i *Dinar de Santa Llúcia*) dins les seves respectives categories de despesa, permetent navegar des de qualsevol línia de l'arbre econòmic fins a l'element d'origen (`openFromEconItem`).

### 4.3. Despeses Nadalenques i Targetes de Mòdul (`js/expenses.js`)
* Organitza les partides no associades a regals individuals en vista per **Categories** o **Kanban d'Estat** amb suport d'arrossegar i deixar anar (*drag & drop*).
* Les categories vinculades a mòduls propis (*Calendari d'Advent* i *Dinar de Santa Llúcia*) mostren una targeta unificada d'enllaç ràpid (`.expense-module-link-box`) amb l'import net sincronitzat al cèntim i accés directe a la pestanya corresponent, sense duplicar caixes buides quan no hi ha despeses manuals addicionals.

---

## 5. Mòdul del Dinar de Santa Llúcia (`js/santallucia.js`)

### 5.1. Disseny d'Interfície i Navegació Adaptativa
* **Capçalera sense imports monetaris:** Mostra any i data de l'edició, any base d'escalat, píndoles d'estat en viu (comensals a taula, postres, pendents, progrés de compres i estat del parament), alertes actives de delegació i accés directe a `📗 Sheets` i `⚙️ Edició i Dades`. Els imports en euros viuen exclusivament a les vistes de compres i despeses.
* ** Disseny d'escriptori (amplada a partir de $1180\text{ px}$):** Commutador superior entre dues vistes d'alta densitat:
  1. **Panell del Dinar (3 columnes simultànies):** *Assistents* a l'esquerra, *Menjar i Compres* al centre flexible i *Logística i Parament* a la dreta.
  2. **Despeses i Escandall:** Vista dedicada a pantalla completa.
* **Disseny mòbil i tauleta (amplada inferior a $1180\text{ px}$):** Commutació neta en 4 sub-pestanyes independents (*Assistents*, *Compres*, *Logística*, *Despeses*), obrint *Assistents* per defecte.
* **Navegador intern de modal (`#slModal`):** En editar qualsevol element existent d'*Assistents*, *Compres* o *Logística*, la capçalera del modal incorpora controls d'avanç i retrocés amb indicador de posició (`1 / N`) i dreceres `Alt + Fletxa Esquerra` / `Alt + Fletxa Dreta`. En canviar d'element, el modal **desa automàticament** els canvis actuals i manté congelada la llista d'identificadors segons els filtres i l'ordre vigents en obrir-lo.

### 5.2. Submòdul 1 — Assistents i Cens Històric (`2015` ençà)
* **Perfils (`profileType`):**
  * `ADULT`: Suma a comensals a taula, a adults confirmats, al parament i (si no és amfitrió ni exempt) al repartiment opcional de costos.
  * `CHILD`: Suma a comensals a taula i al parament general, però queda exclòs de còmputs d'adults (begudes d'adult, cost per adult i repartiment econòmic).
  * `BABY`: Registrat a efectes logístics i familiars, però exclòs de racions, parament i costos.
* **Estats d'assistència (`attendanceStatus`):**
  * `CONFIRMED`: Assistent confirmat a taula.
  * `DESSERT_COFFEE_ONLY`: Assistent només a sobretaula; suma a l'històric d'assistència anual però no altera els comensals de l'àpat principal ni el parament de taula.
  * `PENDING`: Convocat pendent de confirmar.
  * `NOT_ATTENDING`: Baixa de la convocatòria d'enguany (agrupat en bloc plegable inferior).
  * `HISTORICAL_ONLY`: Antics assistents d'edicions passades arxivats fora de la convocatòria actual. Ocults per defecte a la columna operativa i exclosos dels desplegables de delegació i préstecs, però accessibles activant el filtre `🏛️ Arxiu`.
* **Històric i Estadístiques (`🏆 Rànquing`):**
  * Cada fitxa d'assistent permet marcar amb xips d'un toc els anys passats en què va assistir (`attendedYears`, configurable des de `2015` a `edition.pastYears`), mentre que l'any de l'edició actual es computa en directe si l'estat és `CONFIRMED` o `DESSERT_COFFEE_ONLY`.
  * Les files mostren insígnies automàtiques de fidelitat (`👑 Ple`, `🏅 N ed.` o `🌱 Debut`) i el modal `🏆 Rànquing` calcula el rànquing històric d'edicions, la millor ratxa consecutiva, la ratxa activa, els debutants, els clàssics absents i l'evolució anual d'assistents.

### 5.3. Submòdul 2 — Menjar, Begudes i Compres
* **Organització i filtratge:** Agrupació dinàmica per *Botiga* (per defecte), *Categoria* o *Estat*, amb calaix plegable de filtres (cercador textual, amagar comprats, amagar descartats, només delegats i **Mode Balanç Post-Dinar** per anotar sobrants o faltants directament des de la llista).
* **Motor d'escalat proporcional:** Pren com a base l'edició històrica seleccionada (`defaultReferenceYear`, p. ex. `2024`) amb comensals de referència $D_{\text{ref}}$ i adults de referència $A_{\text{ref}}$, aplicant la regla de cada producte per obtenir la quantitat suggerida respecte als comensals actuals $D_{\text{act}}$ i adults actuals $A_{\text{act}}$:
  * `FIXED`: $Q_{\text{sug}} = Q_{\text{ref}}$
  * `PER_DINER`: $Q_{\text{sug}} = \text{roundUnit}\left(Q_{\text{ref}} \cdot \frac{D_{\text{act}}}{D_{\text{ref}}}\right)$
  * `PER_ADULT`: $Q_{\text{sug}} = \text{roundUnit}\left(Q_{\text{ref}} \cdot \frac{A_{\text{act}}}{A_{\text{ref}}}\right)$
  * `MANUAL`: Sense càlcul automàtic.
* **Arrodoniment pràctic (`roundScaledQty`):** Múltiples superiors de $50$ per a grams o mil·lilitres (`g`, `ml`), múltiples superiors de $0{,}05$ per a quilograms o litres (`kg`, `l`), i enters superiors ($\lceil x \rceil$) per a unitats discretes (peces, paquets, ampolles, caixes).
* **Respecte d'*overrides* manuals:** Si l'usuari fixa manualment una quantitat (`isQtyManuallyOverridden = true`) i aquesta difereix del suggeriment escalat, preval el valor manual i es mostra un botó no intrusiu per aplicar el suggeriment en un clic.
* **Alertes de delegació:** Si un producte actiu està delegat a un assistent amb estat `NOT_ATTENDING` o `HISTORICAL_ONLY`, s'emet una alerta destacada tant a la fitxa com a la capçalera del mòdul.
* **Exportació de llista per comerç (`📋 Llista`):** Genera una previsualització editable en text pla pensada per enviar comandes per WhatsApp o treballar en PC (`*Nom Botiga*` seguit de línies `- Producte: quantitat`), incloent per defecte només ítems `PENDING` i amb caselles per afegir `ORDERED`, `BOUGHT_RECEIVED`, el títol de la botiga o les notes d'encàrrec.

### 5.4. Submòdul 3 — Logística i Parament
* **Càlcul de necessitats:** Determina les unitats requerides segons `PER_DINER` ($D_{\text{act}} + \text{buffer}$), `PER_ADULT` ($A_{\text{act}} + \text{buffer}$), `RATIO_PER_DINERS` ($\lceil D_{\text{act}} / \text{divisor} \rceil + \text{buffer}$) o `MANUAL`, amb possibilitat de sobreescriptura manual reversible.
* **Semàfor d'inventari i préstecs:** Compara les unitats necessàries amb l'estoc propi (`ownedQty`, amb indicador `isOwnedVerified`) i suma les unitats cobertes per préstecs o compres actives (`loans`), classificant cada element en *Falta comptar*, *En falten X*, *Cobert*, *Just* o *Suficient*.
* **Integració de compres de logística:** Els registres de `loans` amb `sourceType = 'BUY'` i cost informat s'incorporen automàticament al còmput econòmic sota la partida `MENATGE_DECORACIO`.

### 5.5. Submòdul 4 — Despeses, Escandall i Repartiment Opcional
* **Regla estricta anti-duplicació per comerç:**
  * Si un comerç té un o més tiquets globals registrats a `receipts` (**mode `STORE_RECEIPT`**), el cost real d'aquell comerç és exclusivament la suma dels seus tiquets globals. Si a més hi ha preus reals anotats en ítems individuals del mateix comerç i les sumes difereixen, es mostra un avís informatiu sense sumar-los mai dues vegades.
  * Si un comerç no té cap tiquet global (**mode `ITEM_LEVEL`**), el seu cost real és la suma dels `actualPrice` dels seus ítems no descartats.
* **Previsió pendent (`totalPlannedCost`):** Suma els preus estimats (manuals o escalats des de l'històric) dels ítems encara en estat `PENDING` o `ORDERED` sense preu real pagat; si tota una botiga d'encàrrec no té preus unitaris però disposa de total històric a `historicalTotals`, escala proporcionalment el tiquet de l'any base.
* **Repartiment opcional post-dinar (`isCostSplitEnabled`):**
  * Desactivat per defecte (els amfitrions assumeixen el $100\%$ del cost).
  * Quan s'activa, permet definir un import fix assumit pels amfitrions ($H$) i calcula la quota suggerida entre els adults confirmats no amfitrions i no exempts ($P$):
    $$Q_{\text{sug}} = \frac{\max(0, \text{CostRealTotal} - H)}{P}$$
  * Admet quota manual, exempció individual i registre d'estat `PENDING` / `PAID` amb import personalitzat per convidat.
  * El **Control Econòmic global** i la pestanya **Despeses** reben sempre el **cost net dels amfitrions** ($\text{CostRealTotal} - \text{TotalCobrat}$), reflectint els cobraments com a línia de reemborsament negativa.

### 5.6. Exportació Multipestanya a Google Sheets (`.xlsx`)
* El mòdul incorpora un generador natiu OpenXML (`.xlsx`) amb empaquetat ZIP i taula CRC32 en memòria, sense cap llibreria externa (botó `📗`).
* Genera l'arxiu `Santa_Llucia_<ANY>.xlsx` amb estils tipogràfics, formats numèrics d'euro i percentatge, primeres files immobilitzades i **4 pestanyes**:
  1. `Assistents i Historic` (dades actuals, rànquing, ratxes i matriu anual columna per columna des del `2015`).
  2. `Menjar i Compres` (comerç, categoria, estat, quantitat efectiva vs. suggerida, preus estimat/real, delegació, notes i històric).
  3. `Logistica i Parament` (necessaris, inventari de casa, verificació, balanç de préstecs i detalls).
  4. `Despeses i Escandall` (KPIs executius, escandall per botiga, escandall per categoria, tiquets globals i detall de cobraments si s'escau).

---

## 6. Esquema de Dades del Bloc `santaLlucia`

```json
{
  "edition": {
    "id": "sl_2026",
    "year": 2026,
    "eventDate": "YYYY-MM-DD",
    "defaultReferenceYear": 2024,
    "pastYears": [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
    "isCostSplitEnabled": false,
    "hostAssumedAmount": null,
    "manualQuotaPerGuest": null,
    "generalNotes": "",
    "updatedAt": 0
  },
  "historicalEditions": {
    "2024": { "year": 2024, "adultsCount": 0, "childrenCount": 0, "dinersTotal": 0, "totalCost": 0, "notes": "" }
  },
  "guests": [
    {
      "id": "sl_g_...",
      "name": "string",
      "profileType": "ADULT | CHILD | BABY",
      "attendanceStatus": "CONFIRMED | DESSERT_COFFEE_ONLY | PENDING | NOT_ATTENDING | HISTORICAL_ONLY",
      "isHost": false,
      "attendedYears": [2015, 2016],
      "notes": "",
      "isExemptFromSplit": false,
      "paymentStatus": "N_A | PENDING | PAID",
      "paidAmount": null,
      "sortOrder": 0,
      "updatedAt": 0
    }
  ],
  "stores": [
    {
      "id": "sl_st_...",
      "name": "string",
      "procurementType": "IN_STORE | PREORDER_PICKUP | PREORDER_DELIVERY | ONLINE | HOME_STOCK | GUEST_DELEGATED",
      "defaultOrderNotes": "",
      "editionOrderNotes": "",
      "historicalTotals": {},
      "updatedAt": 0
    }
  ],
  "items": [
    {
      "id": "sl_it_...",
      "name": "string",
      "category": "ESCUDELLA | PICA_PICA | BEGUDES | POSTRES | MENATGE_DECORACIO | ALTRES",
      "storeId": "sl_st_...",
      "status": "PENDING | ORDERED | BOUGHT_RECEIVED | ALREADY_HAVE | SKIPPED",
      "delegatedGuestId": null,
      "delegatedPersonName": "",
      "scalingRule": "FIXED | PER_DINER | PER_ADULT | MANUAL",
      "plannedQtyNumeric": null,
      "plannedQtyUnit": "",
      "plannedQtyDisplay": "",
      "isQtyManuallyOverridden": false,
      "estimatedPrice": null,
      "actualPrice": null,
      "orderPickupNotes": "",
      "postEventBalanceNotes": "",
      "history": [
        {
          "year": 2024,
          "qtyNumeric": null,
          "qtyUnit": "",
          "qtyRawText": "",
          "price": null,
          "wasIncludedInStoreTotal": false,
          "statusThatYear": "BOUGHT | SKIPPED | HOME_STOCK | DELEGATED",
          "balanceNote": ""
        }
      ],
      "updatedAt": 0
    }
  ],
  "logistics": [
    {
      "id": "sl_lg_...",
      "name": "string",
      "calcRule": "PER_DINER | PER_ADULT | RATIO_PER_DINERS | MANUAL",
      "ratioDivisor": 6,
      "extraBuffer": 0,
      "neededQtyManual": null,
      "ownedQty": 0,
      "ownedDetails": "",
      "isOwnedVerified": false,
      "notes": "",
      "loans": [
        {
          "id": "sl_ln_...",
          "sourceType": "BORROWED | BUY",
          "providerGuestId": null,
          "providerPerson": "string",
          "qty": 1,
          "loanStatus": "TO_REQUEST | REQUESTED | COLLECTED | RETURNED | CANCELLED",
          "pickupNotes": "",
          "purchaseCost": null
        }
      ],
      "updatedAt": 0
    }
  ],
  "receipts": [
    {
      "id": "sl_rc_...",
      "storeId": "sl_st_... | null",
      "category": "ESCUDELLA | ... | null",
      "concept": "string",
      "amount": 0,
      "expenseDate": "YYYY-MM-DD",
      "updatedAt": 0
    }
  ]
}
```

---

## 7. Manteniment, Disseny CSS i Control de Versions

* **Regla global de botons i formularis:** El full d'estils base defineix `width: 100%` per als elements `<button>`, `<input>` i `<select>` pensats per a formularis modals. Qualsevol botó o selector compacte dins de capçaleres, barres d'eines o targetes ha d'especificar explícitament `width: auto` i `flex-shrink: 0`.
* **Protecció anti-desbordament en graelles:** Totes les columnes CSS Grid i contenidors Flex amb text dinàmic han d'incorporar `minmax(0, 1fr)`, `min-width: 0` i `overflow-wrap: anywhere` per garantir zero desbordament horitzontal en mòbil i escriptori.
* **Cache-Busting:** En modificar `style.css`, cal incrementar el paràmetre de versió de `<link rel="stylesheet" href="style.css?v=X.Y">` i el peu de pàgina d'`index.html`.

### Historial de versions recents
* **v9.0 — Arquitectura Modular ES:** Separació en mòduls independents (`core`, `gifts`, `expenses`, `advent`, `santallucia`) i arbre de Control Econòmic unificat.
* **v9.2 — Mòdul Complet de Santa Llúcia:** Panell operatiu de 3 columnes a PC i 4 pestanyes a mòbil, escalat proporcional sobre històric, parament amb préstecs, escandall anti-duplicació, repartiment opcional vinculat pel cost net al pressupost global i targetes d'enllaç unificades a *Despeses*.
* **v9.3 — Productivitat, Cens Històric i Full de Càlcul:** Exportació de llista per botiga per a WhatsApp/PC (`📋 Llista`), navegador anterior/següent amb auto-guardat a `#slModal`, cens històric d'assistència des del `2015` amb estat arxivat (`🏛️ Arxiu`) i modal `🏆 Rànquing`, i exportació nativa multipestanya `.xlsx` (`📗 Sheets`) per a Google Sheets.
