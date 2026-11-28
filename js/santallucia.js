/* ==========================================================================
 * NADAL TRACKER - JS/SANTALLUCIA.JS (Índex de blocs)
 * [1] Constants de domini, estat local de UI i inicialització de dades
 * [2] Sincronització multi-dispositiu (mergeData) i pont econòmic amb Core
 * [3] Motors de càlcul (Assistents, Escalat, Logística, Escandall i Alertes)
 * [4] Muntatge del DOM, capçalera d'edició i navegació PC (3 col.) / Mòbil
 * [5] Renderitzat dels 4 submòduls (Assistents, Compres, Logística, Despeses)
 * [6] Accions ràpides inline (1 clic, Mode Balanç, préstecs i repartiment)
 * [7] Modal dinàmic (#slModal) — CRUD complet i Importació/Exportació JSON
 * ========================================================================== */

import { core, ALL_MODAL_IDS } from './core.js';

const PROFILE_META = {
    ADULT: { label: 'Adult', short: 'Ad.', icon: '👤' },
    CHILD: { label: 'Nen/a', short: 'Nen/a', icon: '🧒' },
    BABY: { label: 'Bebè', short: 'Bebè', icon: '👶' }
};

const ATTENDANCE_META = {
    CONFIRMED: { label: 'Confirmat', icon: '✅', cls: 'st-confirmed' },
    DESSERT_COFFEE_ONLY: { label: 'Només postres/cafè', icon: '☕', cls: 'st-dessert' },
    PENDING: { label: 'Pendent', icon: '⏳', cls: 'st-pending' },
    NOT_ATTENDING: { label: 'No ve', icon: '❌', cls: 'st-no' }
};

const STORE_PROCUREMENT_META = {
    IN_STORE: { label: 'Compra presencial', short: 'Presencial', icon: '🛒' },
    PREORDER_PICKUP: { label: 'Encàrrec amb recollida', short: 'Encàrrec', icon: '📦' },
    PREORDER_DELIVERY: { label: 'Encàrrec a domicili', short: 'Domicili', icon: '🚚' },
    ONLINE: { label: 'Compra online', short: 'Online', icon: '🌐' },
    HOME_STOCK: { label: 'Estoc casa / celler', short: 'Casa/Celler', icon: '🏠' },
    GUEST_DELEGATED: { label: 'Delegat a convidat', short: 'Delegat', icon: '🤝' }
};

const ITEM_CATEGORY_META = {
    ESCUDELLA: { label: 'Escudella', icon: '🍲' },
    PICA_PICA: { label: 'Pica-Pica', icon: '🫒' },
    BEGUDES: { label: 'Begudes', icon: '🍷' },
    POSTRES: { label: 'Postres', icon: '🍫' },
    MENATGE_DECORACIO: { label: 'Menatge i Decoració', icon: '🕯️' },
    ALTRES: { label: 'Altres', icon: '🧺' },
    MIXT: { label: 'Mixt / Supermercat', icon: '🛍️' },
    AJUST_TIQUET: { label: 'Sense classificar / Ajust tiquet', icon: '🧾' }
};

const ITEM_CATEGORIES_ORDER = ['ESCUDELLA', 'PICA_PICA', 'BEGUDES', 'POSTRES', 'MENATGE_DECORACIO', 'ALTRES'];

const ITEM_STATUS_META = {
    PENDING: { label: 'Pendent', icon: '⏳', cls: 'idea' },
    ORDERED: { label: 'Encarregat', icon: '📦', cls: 'decidit' },
    BOUGHT_RECEIVED: { label: 'Comprat / Rebut', icon: '✅', cls: 'tenim' },
    ALREADY_HAVE: { label: 'Ja ho tenim', icon: '🏠', cls: 'embolicat' },
    SKIPPED: { label: 'No ho demanem', icon: '🚫', cls: 'descartat' }
};

const ITEM_STATUS_ORDER = ['PENDING', 'ORDERED', 'BOUGHT_RECEIVED', 'ALREADY_HAVE', 'SKIPPED'];

const SCALING_RULE_META = {
    FIXED: 'Fixa (no depèn d’assistents)',
    PER_DINER: 'Proporcional per comensal (adults + nens)',
    PER_ADULT: 'Proporcional per adult',
    MANUAL: 'Manual (sense escalat automàtic)'
};

const LOGISTICS_RULE_META = {
    PER_DINER: '1 per comensal a taula (adults + nens)',
    PER_ADULT: '1 per adult confirmat',
    RATIO_PER_DINERS: 'Ràtio per comensals (ex. 1 cada X)',
    MANUAL: 'Quantitat fixa / manual'
};

const LOAN_STATUS_META = {
    TO_REQUEST: { label: 'Pendent demanar', icon: '⏳', cls: 'idea' },
    REQUESTED: { label: 'Demanat / Confirmat', icon: '📞', cls: 'decidit' },
    COLLECTED: { label: 'Recollit / A casa', icon: '✅', cls: 'tenim' },
    RETURNED: { label: 'Retornat', icon: '↩️', cls: 'embolicat' },
    CANCELLED: { label: 'Cancel·lat', icon: '🚫', cls: 'descartat' }
};

export const santaLluciaView = {
    sectionId: 'santaLluciaViewSection',
    hideFloatingBtn: () => true,

    /* --- [1] CONSTANTS DE DOMINI, ESTAT LOCAL DE UI I INICIALITZACIÓ --- */
    pcView: 'board', // 'board' | 'expenses'
    mobileTab: 'guests', // 'guests' | 'shopping' | 'logistics' | 'expenses'
    guestNotesOnly: false,
    showNotAttending: false,

    shopGroup: 'store', // 'store' | 'category' | 'status'
    shopFiltersOpen: false,
    shopSearch: '',
    hideBought: false,
    hideSkipped: false,
    onlyDelegated: false,
    balanceMode: false,

    modalCtx: null,

    uid: (prefix) => `sl_${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,

    parseNum: (raw) => {
        if (raw === null || raw === undefined || raw === '') return null;
        if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
        const n = core.parseMoneyInput(raw);
        return Number.isNaN(n) ? null : n;
    },

    formatQtyNum: (n) => {
        if (n === null || n === undefined || !Number.isFinite(Number(n))) return '';
        const val = Number(Number(n).toFixed(3));
        return val.toLocaleString('ca-ES', { maximumFractionDigits: 3 });
    },

    createEmptyData: () => {
        const year = core.getChristmasYear();
        return {
            edition: {
                id: `sl_${year}`,
                year,
                eventDate: '',
                defaultReferenceYear: 2024,
                isCostSplitEnabled: false,
                hostAssumedAmount: null,
                manualQuotaPerGuest: null,
                generalNotes: '',
                updatedAt: 0
            },
            historicalEditions: {},
            guests: [],
            stores: [],
            items: [],
            logistics: [],
            receipts: []
        };
    },

    ensureData: (raw) => {
        const base = santaLluciaView.createEmptyData();
        if (!raw || typeof raw !== 'object') return base;

        const histMap = {};
        if (Array.isArray(raw.historicalEditions)) {
            raw.historicalEditions.forEach(h => {
                if (h && h.year) histMap[String(h.year)] = h;
            });
        } else if (raw.historicalEditions && typeof raw.historicalEditions === 'object') {
            Object.entries(raw.historicalEditions).forEach(([k, v]) => {
                if (v && typeof v === 'object') {
                    const y = v.year || Number(k);
                    histMap[String(y)] = Object.assign({ year: Number(y) }, v);
                }
            });
        }

        const normItems = Array.isArray(raw.items) ? raw.items.map(it => Object.assign({
            category: 'ALTRES',
            status: 'PENDING',
            scalingRule: 'MANUAL',
            plannedQtyNumeric: null,
            plannedQtyUnit: '',
            plannedQtyDisplay: '',
            isQtyManuallyOverridden: false,
            estimatedPrice: null,
            actualPrice: null,
            delegatedGuestId: null,
            delegatedPersonName: '',
            orderPickupNotes: '',
            postEventBalanceNotes: '',
            history: []
        }, it, {
            history: Array.isArray(it?.history) ? it.history : []
        })) : [];

        const normLogistics = Array.isArray(raw.logistics) ? raw.logistics.map(lg => Object.assign({
            calcRule: 'PER_DINER',
            ratioDivisor: null,
            extraBuffer: 0,
            neededQtyManual: null,
            ownedQty: 0,
            ownedDetails: '',
            isOwnedVerified: false,
            notes: '',
            loans: []
        }, lg, {
            loans: Array.isArray(lg?.loans) ? lg.loans : []
        })) : [];

        return {
            edition: Object.assign({}, base.edition, raw.edition || {}),
            historicalEditions: histMap,
            guests: Array.isArray(raw.guests) ? raw.guests : [],
            stores: Array.isArray(raw.stores) ? raw.stores : [],
            items: normItems,
            logistics: normLogistics,
            receipts: Array.isArray(raw.receipts) ? raw.receipts : []
        };
    },

    getData: () => {
        core.data.santaLlucia = santaLluciaView.ensureData(core.data.santaLlucia);
        return core.data.santaLlucia;
    },

    markDeleted: (id) => {
        if (!id) return;
        if (!core.data.deletedIds) core.data.deletedIds = [];
        if (!core.data.deletedIds.includes(id)) core.data.deletedIds.push(id);
    },

    /* --- [2] SINCRONITZACIÓ MULTI-DISPOSITIU I PONT ECONÒMIC AMB CORE --- */
    hasContent: () => {
        const sl = santaLluciaView.ensureData(core.data.santaLlucia);
        return sl.guests.length > 0
            || sl.stores.length > 0
            || sl.items.length > 0
            || sl.logistics.length > 0
            || sl.receipts.length > 0;
    },

    mergeData: (remoteRaw, localRaw, mergedDeletedSet) => {
        const delSet = mergedDeletedSet instanceof Set
            ? mergedDeletedSet
            : new Set(mergedDeletedSet || []);
        const r = santaLluciaView.ensureData(remoteRaw);
        const l = santaLluciaView.ensureData(localRaw);

        const mergeList = (rArr, lArr) => {
            const map = new Map();
            (rArr || []).forEach(x => {
                if (x && x.id && !delSet.has(x.id)) map.set(x.id, x);
            });
            (lArr || []).forEach(x => {
                if (!x || !x.id || delSet.has(x.id)) return;
                const prev = map.get(x.id);
                if (!prev || (x.updatedAt || 0) >= (prev.updatedAt || 0)) {
                    map.set(x.id, x);
                }
            });
            return Array.from(map.values());
        };

        const mergedLogistics = mergeList(r.logistics, l.logistics).map(lg => {
            const cleanLoans = (lg.loans || []).filter(ln => ln && ln.id && !delSet.has(ln.id));
            return Object.assign({}, lg, { loans: cleanLoans });
        });

        const mergedEdition = (l.edition.updatedAt || 0) >= (r.edition.updatedAt || 0) ? l.edition : r.edition;

        return {
            edition: mergedEdition,
            historicalEditions: Object.assign({}, r.historicalEditions, l.historicalEditions),
            guests: mergeList(r.guests, l.guests),
            stores: mergeList(r.stores, l.stores),
            items: mergeList(r.items, l.items),
            logistics: mergedLogistics,
            receipts: mergeList(r.receipts, l.receipts)
        };
    },

    getEconomicSummary: () => {
        if (!santaLluciaView.hasContent()) {
            return { spent: 0, planned: 0, count: 0, hasModuleData: false, items: [] };
        }
        const sl = santaLluciaView.getData();
        const counters = santaLluciaView.computeGuestCounters(sl);
        const fin = santaLluciaView.computeFinancials(sl, counters);

        const slCat = "🍲 Dinar de Santa Llúcia";
        const econItems = [];

        fin.byStore.forEach(st => {
            if (st.realCost <= 0) return;
            econItems.push({
                kind: 'santaLlucia',
                id: `store:${st.storeId}`,
                title: `🏪 ${st.storeName}${st.mode === 'STORE_RECEIPT' ? ' (tiquet)' : ''}`,
                state: 'Comprat',
                event: slCat,
                amount: st.realCost,
                totalPrice: st.realCost,
                splitCount: 1,
                isApprox: false,
                isSpent: true
            });
        });

        fin.unlinkedReceipts.forEach(r => {
            const amt = santaLluciaView.parseNum(r.amount) || 0;
            if (amt <= 0) return;
            econItems.push({
                kind: 'santaLlucia',
                id: `receipt:${r.id}`,
                title: `🧾 ${r.concept || 'Despesa Santa Llúcia'}`,
                state: 'Comprat',
                event: slCat,
                amount: amt,
                totalPrice: amt,
                splitCount: 1,
                isApprox: false,
                isSpent: true
            });
        });

        fin.logisticsPurchases.forEach(lp => {
            econItems.push({
                kind: 'santaLlucia',
                id: `loan:${lp.loanId}`,
                title: `🪑 ${lp.name}${lp.providerPerson ? ` (${lp.providerPerson})` : ''}`,
                state: 'Comprat',
                event: slCat,
                amount: lp.amount,
                totalPrice: lp.amount,
                splitCount: 1,
                isApprox: false,
                isSpent: true
            });
        });

        const rawSpent = fin.totalRealCost;
        let effectiveSpent = rawSpent;

        if (fin.isSplitEnabled && fin.totalCollected > 0) {
            const deduction = Math.min(rawSpent, fin.totalCollected);
            effectiveSpent = Number(Math.max(0, rawSpent - deduction).toFixed(2));
            if (deduction > 0) {
                econItems.push({
                    kind: 'santaLlucia',
                    id: 'split:collected',
                    title: '🤝 Aportacions cobrades convidats',
                    state: 'Comprat',
                    event: slCat,
                    amount: -deduction,
                    totalPrice: -deduction,
                    splitCount: 1,
                    isApprox: false,
                    isSpent: true
                });
            }
        }

        if (fin.totalPlannedCost > 0) {
            econItems.push({
                kind: 'santaLlucia',
                id: 'planned:all',
                title: '⏳ Previsió pendent de compra / encàrrec',
                state: 'Decidit',
                event: slCat,
                amount: fin.totalPlannedCost,
                totalPrice: fin.totalPlannedCost,
                splitCount: 1,
                isApprox: true,
                isSpent: false
            });
        }

        return {
            spent: effectiveSpent,
            planned: fin.totalPlannedCost,
            count: econItems.filter(x => x.isSpent && x.amount > 0).length,
            hasModuleData: true,
            items: econItems
        };
    },

    openFromEcon: () => {
        santaLluciaView.setActiveTab('expenses');
    },

    /* --- [3] MOTORS DE CÀLCUL (ASSISTENTS, ESCALAT, LOGÍSTICA, ESCANDALL) --- */
    computeGuestCounters: (sl) => {
        const guests = sl.guests || [];
        let confirmedAdults = 0;
        let confirmedChildren = 0;
        let confirmedBabies = 0;
        let dessertCoffeeCount = 0;
        let pendingCount = 0;
        let notAttendingCount = 0;
        let notesCount = 0;

        guests.forEach(g => {
            if (g.notes && g.notes.trim() && g.attendanceStatus !== 'NOT_ATTENDING') notesCount++;
            if (g.attendanceStatus === 'CONFIRMED') {
                if (g.profileType === 'ADULT') confirmedAdults++;
                else if (g.profileType === 'CHILD') confirmedChildren++;
                else if (g.profileType === 'BABY') confirmedBabies++;
            } else if (g.attendanceStatus === 'DESSERT_COFFEE_ONLY') {
                dessertCoffeeCount++;
            } else if (g.attendanceStatus === 'PENDING') {
                pendingCount++;
            } else if (g.attendanceStatus === 'NOT_ATTENDING') {
                notAttendingCount++;
            }
        });

        return {
            confirmedAdults,
            confirmedChildren,
            confirmedBabies,
            totalDiners: confirmedAdults + confirmedChildren,
            dessertCoffeeCount,
            pendingCount,
            notAttendingCount,
            notesCount,
            totalGuests: guests.length
        };
    },

    roundScaledQty: (rawQty, unitStr) => {
        if (rawQty === null || rawQty === undefined || !Number.isFinite(rawQty)) return null;
        if (rawQty <= 0) return 0;
        const u = String(unitStr || '').trim().toLowerCase();

        if (u === 'g' || u === 'gr' || u === 'grams' || u === 'ml') {
            return Math.max(50, Math.ceil((rawQty - 1e-9) / 50) * 50);
        }
        if (u === 'kg' || u === 'l' || u === 'litres' || u === 'litre') {
            return Number(Math.max(0.05, Math.ceil((rawQty - 1e-9) / 0.05) * 0.05).toFixed(2));
        }
        return Math.max(1, Math.ceil(rawQty - 1e-9));
    },

    computeItemMetrics: (item, sl, counters) => {
        const refYearPref = Number(sl.edition.defaultReferenceYear) || 2024;
        const history = Array.isArray(item.history) ? item.history.slice().sort((a, b) => (b.year || 0) - (a.year || 0)) : [];
        const hasHistory = history.length > 0;

        const refQtyRec = history.find(h => Number(h.year) === refYearPref && santaLluciaView.parseNum(h.qtyNumeric) > 0)
            || history.find(h => santaLluciaView.parseNum(h.qtyNumeric) > 0)
            || null;

        const displayHistRec = history.find(h => Number(h.year) === refYearPref) || history[0] || null;
        const balanceHistNote = history.find(h => h.balanceNote && h.balanceNote.trim())?.balanceNote?.trim() || '';

        let suggestedQtyNumeric = null;
        const unit = (item.plannedQtyUnit || refQtyRec?.qtyUnit || '').trim();

        if (refQtyRec && item.scalingRule !== 'MANUAL') {
            const qRef = santaLluciaView.parseNum(refQtyRec.qtyNumeric);
            const histEd = sl.historicalEditions[String(refQtyRec.year)] || null;
            const dRef = histEd ? (Number(histEd.dinersTotal) || 0) : 0;
            const aRef = histEd ? (Number(histEd.adultsCount) || 0) : 0;

            if (qRef && qRef > 0) {
                if (item.scalingRule === 'FIXED') {
                    suggestedQtyNumeric = Number(qRef.toFixed(3));
                } else if (item.scalingRule === 'PER_DINER' && dRef > 0) {
                    const raw = counters.totalDiners > 0 ? qRef * (counters.totalDiners / dRef) : 0;
                    suggestedQtyNumeric = santaLluciaView.roundScaledQty(raw, unit);
                } else if (item.scalingRule === 'PER_ADULT' && aRef > 0) {
                    const raw = counters.confirmedAdults > 0 ? qRef * (counters.confirmedAdults / aRef) : 0;
                    suggestedQtyNumeric = santaLluciaView.roundScaledQty(raw, unit);
                }
            }
        }

        const manualNum = santaLluciaView.parseNum(item.plannedQtyNumeric);
        let effectiveQtyNumeric = null;
        if (item.isQtyManuallyOverridden) {
            effectiveQtyNumeric = manualNum;
        } else if (suggestedQtyNumeric !== null) {
            effectiveQtyNumeric = suggestedQtyNumeric;
        } else {
            effectiveQtyNumeric = manualNum;
        }

        let effectiveQtyLabel = '';
        if (item.isQtyManuallyOverridden && item.plannedQtyDisplay && item.plannedQtyDisplay.trim()) {
            effectiveQtyLabel = item.plannedQtyDisplay.trim();
        } else if (effectiveQtyNumeric !== null) {
            effectiveQtyLabel = `${santaLluciaView.formatQtyNum(effectiveQtyNumeric)}${unit ? ' ' + unit : ''}`;
        } else if (item.plannedQtyDisplay && item.plannedQtyDisplay.trim()) {
            effectiveQtyLabel = item.plannedQtyDisplay.trim();
        } else if (displayHistRec?.qtyRawText && displayHistRec.statusThatYear !== 'SKIPPED') {
            effectiveQtyLabel = displayHistRec.qtyRawText;
        }

        const isOverriddenDiff = Boolean(
            item.isQtyManuallyOverridden
            && suggestedQtyNumeric !== null
            && (manualNum === null || Math.abs(manualNum - suggestedQtyNumeric) > 0.001)
        );

        let autoEstimatedPrice = null;
        const priceRec = history.find(h => Number(h.year) === refYearPref && santaLluciaView.parseNum(h.price) > 0 && !h.wasIncludedInStoreTotal)
            || history.find(h => santaLluciaView.parseNum(h.price) > 0 && !h.wasIncludedInStoreTotal)
            || null;

        if (priceRec) {
            const pRef = santaLluciaView.parseNum(priceRec.price);
            const qPriceRef = santaLluciaView.parseNum(priceRec.qtyNumeric);
            const histEd = sl.historicalEditions[String(priceRec.year)] || null;
            if (pRef && pRef > 0) {
                if (qPriceRef && qPriceRef > 0 && effectiveQtyNumeric !== null && effectiveQtyNumeric >= 0) {
                    autoEstimatedPrice = Number((pRef * (effectiveQtyNumeric / qPriceRef)).toFixed(2));
                } else if (item.scalingRule === 'PER_DINER' && histEd?.dinersTotal > 0) {
                    autoEstimatedPrice = Number((pRef * (counters.totalDiners / histEd.dinersTotal)).toFixed(2));
                } else if (item.scalingRule === 'PER_ADULT' && histEd?.adultsCount > 0) {
                    autoEstimatedPrice = Number((pRef * (counters.confirmedAdults / histEd.adultsCount)).toFixed(2));
                } else {
                    autoEstimatedPrice = Number(pRef.toFixed(2));
                }
            }
        }

        const manualEst = santaLluciaView.parseNum(item.estimatedPrice);
        const effectiveEstimatedPrice = manualEst !== null ? manualEst : autoEstimatedPrice;
        const actualPriceVal = santaLluciaView.parseNum(item.actualPrice);

        let delegatedGuest = null;
        if (item.delegatedGuestId) {
            delegatedGuest = (sl.guests || []).find(g => g.id === item.delegatedGuestId) || null;
        }
        const delegatedLabel = delegatedGuest
            ? delegatedGuest.name
            : (item.delegatedPersonName ? item.delegatedPersonName.trim() : '');
        const delegatedNotAttending = Boolean(delegatedGuest && delegatedGuest.attendanceStatus === 'NOT_ATTENDING' && item.status !== 'SKIPPED');

        return {
            hasHistory,
            refQtyRec,
            displayHistRec,
            balanceHistNote,
            unit,
            suggestedQtyNumeric,
            suggestedLabel: suggestedQtyNumeric !== null ? `${santaLluciaView.formatQtyNum(suggestedQtyNumeric)}${unit ? ' ' + unit : ''}` : '',
            effectiveQtyNumeric,
            effectiveQtyLabel,
            isOverriddenDiff,
            autoEstimatedPrice,
            effectiveEstimatedPrice,
            actualPriceVal,
            delegatedGuest,
            delegatedLabel,
            delegatedNotAttending
        };
    },

    computeLogisticsMetrics: (lg, sl, counters) => {
        const buffer = parseInt(lg.extraBuffer, 10) || 0;
        let neededAuto = null;
        if (lg.calcRule === 'PER_DINER') {
            neededAuto = counters.totalDiners + buffer;
        } else if (lg.calcRule === 'PER_ADULT') {
            neededAuto = counters.confirmedAdults + buffer;
        } else if (lg.calcRule === 'RATIO_PER_DINERS') {
            const div = Math.max(1, parseInt(lg.ratioDivisor, 10) || 6);
            neededAuto = counters.totalDiners > 0 ? Math.ceil(counters.totalDiners / div) + buffer : 0;
        }

        const manualVal = santaLluciaView.parseNum(lg.neededQtyManual);
        const isManual = manualVal !== null && lg.calcRule !== 'MANUAL';
        const effectiveNeeded = manualVal !== null ? Math.max(0, Math.round(manualVal)) : (neededAuto ?? 0);
        const ownedQty = Math.max(0, parseInt(lg.ownedQty, 10) || 0);
        const missingQty = Math.max(0, effectiveNeeded - ownedQty);

        const activeLoans = (lg.loans || []).filter(ln => ln.loanStatus !== 'CANCELLED');
        const coveredByLoans = activeLoans.reduce((acc, ln) => acc + (Math.max(0, parseInt(ln.qty, 10) || 0)), 0);
        const netMissing = Math.max(0, missingQty - coveredByLoans);

        let statusKey = 'OK';
        let statusLabel = '🟢 Suficient';
        let statusCls = 'tenim';

        if (!lg.isOwnedVerified) {
            statusKey = 'NEEDS_COUNT';
            statusLabel = '🔍 Falta comptar';
            statusCls = 'idea';
        } else if (netMissing > 0) {
            statusKey = 'NEEDS_ACTION';
            statusLabel = `🔴 En falten ${netMissing}`;
            statusCls = 'overdue';
        } else if (missingQty > 0 && netMissing === 0) {
            statusKey = 'COVERED_BY_LOAN';
            statusLabel = `🔵 Cobert (${coveredByLoans})`;
            statusCls = 'delivery';
        } else if (effectiveNeeded > 0 && (ownedQty - effectiveNeeded) <= 1) {
            statusKey = 'TIGHT';
            statusLabel = '🟡 Just';
            statusCls = 'decidit';
        }

        const loanGuestAlerts = [];
        activeLoans.forEach(ln => {
            if (!ln.providerGuestId || ln.loanStatus === 'COLLECTED' || ln.loanStatus === 'RETURNED') return;
            const g = (sl.guests || []).find(x => x.id === ln.providerGuestId);
            if (g && g.attendanceStatus === 'NOT_ATTENDING') {
                loanGuestAlerts.push({ guestName: g.name, itemName: lg.name, qty: ln.qty });
            }
        });

        return {
            neededAuto,
            isManual,
            effectiveNeeded,
            ownedQty,
            missingQty,
            coveredByLoans,
            netMissing,
            statusKey,
            statusLabel,
            statusCls,
            loanGuestAlerts
        };
    },

    computeFinancials: (sl, counters) => {
        const stores = sl.stores || [];
        const items = sl.items || [];
        const logistics = sl.logistics || [];
        const receipts = sl.receipts || [];
        const edition = sl.edition;
        const refYear = String(edition.defaultReferenceYear || 2024);
        const refEd = sl.historicalEditions[refYear] || null;

        const storeMap = new Map(stores.map(s => [s.id, s]));
        const byStore = [];
        const byCategory = {};
        const addCat = (catKey, amt) => {
            if (!amt || Math.abs(amt) < 0.001) return;
            const k = ITEM_CATEGORY_META[catKey] ? catKey : 'ALTRES';
            byCategory[k] = Number(((byCategory[k] || 0) + amt).toFixed(2));
        };

        let totalRealCost = 0;
        let totalPlannedCost = 0;
        const storeWarnings = [];

        stores.forEach(store => {
            const storeReceipts = receipts.filter(r => r.storeId === store.id);
            const activeItems = items.filter(it => it.storeId === store.id && it.status !== 'SKIPPED');

            const receiptSum = storeReceipts.reduce((acc, r) => acc + (santaLluciaView.parseNum(r.amount) || 0), 0);
            const itemActualSum = activeItems.reduce((acc, it) => {
                const p = santaLluciaView.parseNum(it.actualPrice);
                return acc + (p && p > 0 ? p : 0);
            }, 0);

            const hasReceipts = storeReceipts.length > 0;
            const mode = hasReceipts ? 'STORE_RECEIPT' : 'ITEM_LEVEL';
            const realCost = Number((hasReceipts ? receiptSum : itemActualSum).toFixed(2));

            if (hasReceipts && receiptSum > 0 && itemActualSum > 0 && Math.abs(receiptSum - itemActualSum) > 0.01) {
                storeWarnings.push({
                    storeId: store.id,
                    storeName: store.name,
                    receiptSum: Number(receiptSum.toFixed(2)),
                    itemActualSum: Number(itemActualSum.toFixed(2)),
                    diff: Number((receiptSum - itemActualSum).toFixed(2))
                });
            }

            let plannedCost = 0;
            const pendingItems = activeItems.filter(it =>
                (it.status === 'PENDING' || it.status === 'ORDERED')
                && !(santaLluciaView.parseNum(it.actualPrice) > 0)
            );
            pendingItems.forEach(it => {
                const m = santaLluciaView.computeItemMetrics(it, sl, counters);
                if (m.effectiveEstimatedPrice && m.effectiveEstimatedPrice > 0) {
                    plannedCost += m.effectiveEstimatedPrice;
                }
            });

            if (!hasReceipts && realCost === 0 && plannedCost === 0 && pendingItems.length > 0 && store.historicalTotals) {
                const histTotal = santaLluciaView.parseNum(store.historicalTotals[refYear]);
                if (histTotal && histTotal > 0) {
                    const ratio = (refEd && refEd.dinersTotal > 0 && counters.totalDiners > 0)
                        ? (counters.totalDiners / refEd.dinersTotal)
                        : 1;
                    plannedCost = histTotal * ratio;
                }
            }
            plannedCost = Number(plannedCost.toFixed(2));

            totalRealCost += realCost;
            totalPlannedCost += plannedCost;

            if (realCost > 0) {
                if (mode === 'ITEM_LEVEL') {
                    activeItems.forEach(it => {
                        const p = santaLluciaView.parseNum(it.actualPrice);
                        if (p && p > 0) addCat(it.category || 'ALTRES', p);
                    });
                } else {
                    const activeCats = Array.from(new Set(activeItems.map(it => it.category).filter(Boolean)));
                    const explicitReceiptCats = storeReceipts.filter(r => r.category);
                    if (explicitReceiptCats.length === storeReceipts.length && storeReceipts.length > 0) {
                        storeReceipts.forEach(r => addCat(r.category, santaLluciaView.parseNum(r.amount) || 0));
                    } else if (activeCats.length === 1) {
                        addCat(activeCats[0], realCost);
                    } else if (itemActualSum > 0) {
                        if (itemActualSum <= realCost + 0.01) {
                            activeItems.forEach(it => {
                                const p = santaLluciaView.parseNum(it.actualPrice);
                                if (p && p > 0) addCat(it.category || 'ALTRES', p);
                            });
                            const rem = realCost - itemActualSum;
                            if (Math.abs(rem) > 0.01) addCat('AJUST_TIQUET', rem);
                        } else {
                            const scale = realCost / itemActualSum;
                            activeItems.forEach(it => {
                                const p = santaLluciaView.parseNum(it.actualPrice);
                                if (p && p > 0) addCat(it.category || 'ALTRES', p * scale);
                            });
                        }
                    } else {
                        addCat('MIXT', realCost);
                    }
                }
            }

            if (realCost > 0 || plannedCost > 0 || hasReceipts || activeItems.length > 0) {
                byStore.push({
                    storeId: store.id,
                    storeName: store.name,
                    mode,
                    receiptCount: storeReceipts.length,
                    realCost,
                    plannedCost,
                    estimatedTotal: Number((realCost + plannedCost).toFixed(2))
                });
            }
        });

        const unlinkedReceipts = receipts.filter(r => !r.storeId || !storeMap.has(r.storeId));
        let otherUnlinkedCost = 0;
        unlinkedReceipts.forEach(r => {
            const amt = santaLluciaView.parseNum(r.amount) || 0;
            if (amt > 0) {
                otherUnlinkedCost += amt;
                totalRealCost += amt;
                addCat(r.category || 'ALTRES', amt);
            }
        });

        let logisticsRealCost = 0;
        const logisticsPurchases = [];
        logistics.forEach(lg => {
            (lg.loans || []).forEach(ln => {
                if (ln.sourceType !== 'BUY' || ln.loanStatus === 'CANCELLED') return;
                const amt = santaLluciaView.parseNum(ln.purchaseCost) || 0;
                if (amt <= 0) return;
                logisticsRealCost += amt;
                totalRealCost += amt;
                addCat('MENATGE_DECORACIO', amt);
                logisticsPurchases.push({
                    logisticsId: lg.id,
                    loanId: ln.id,
                    name: lg.name,
                    providerPerson: ln.providerPerson || '',
                    loanStatus: ln.loanStatus,
                    amount: Number(amt.toFixed(2))
                });
            });
        });

        // Ítems orfes sense botiga vàlida
        items.filter(it => (!it.storeId || !storeMap.has(it.storeId)) && it.status !== 'SKIPPED').forEach(it => {
            const p = santaLluciaView.parseNum(it.actualPrice);
            if (p && p > 0) {
                totalRealCost += p;
                addCat(it.category || 'ALTRES', p);
            } else if (it.status === 'PENDING' || it.status === 'ORDERED') {
                const m = santaLluciaView.computeItemMetrics(it, sl, counters);
                if (m.effectiveEstimatedPrice && m.effectiveEstimatedPrice > 0) {
                    totalPlannedCost += m.effectiveEstimatedPrice;
                }
            }
        });

        totalRealCost = Number(totalRealCost.toFixed(2));
        totalPlannedCost = Number(totalPlannedCost.toFixed(2));
        const totalEstimatedCost = Number((totalRealCost + totalPlannedCost).toFixed(2));

        const realCostPerAdult = counters.confirmedAdults > 0
            ? Number((totalRealCost / counters.confirmedAdults).toFixed(2))
            : null;
        const estimatedCostPerAdult = counters.confirmedAdults > 0
            ? Number((totalEstimatedCost / counters.confirmedAdults).toFixed(2))
            : null;

        // Repartiment opcional post-dinar
        const isSplitEnabled = Boolean(edition.isCostSplitEnabled);
        const eligibleAdults = (sl.guests || []).filter(g =>
            g.profileType === 'ADULT'
            && g.attendanceStatus === 'CONFIRMED'
            && !g.isHost
        );
        const payingGuests = eligibleAdults.filter(g => !g.isExemptFromSplit);

        const hostAssumedAmount = santaLluciaView.parseNum(edition.hostAssumedAmount) || 0;
        const amountToSplit = Math.max(0, Number((totalRealCost - hostAssumedAmount).toFixed(2)));
        const suggestedQuota = payingGuests.length > 0
            ? Number((amountToSplit / payingGuests.length).toFixed(2))
            : null;
        const manualQuota = santaLluciaView.parseNum(edition.manualQuotaPerGuest);
        const effectiveQuota = manualQuota !== null ? manualQuota : suggestedQuota;
        const expectedFromGuests = effectiveQuota !== null
            ? Number((effectiveQuota * payingGuests.length).toFixed(2))
            : 0;

        let totalCollected = 0;
        if (isSplitEnabled) {
            payingGuests.forEach(g => {
                if (g.paymentStatus === 'PAID') {
                    const customPaid = santaLluciaView.parseNum(g.paidAmount);
                    totalCollected += (customPaid !== null ? customPaid : (effectiveQuota || 0));
                }
            });
        }
        totalCollected = Number(totalCollected.toFixed(2));
        const pendingToCollect = isSplitEnabled
            ? Math.max(0, Number((expectedFromGuests - totalCollected).toFixed(2)))
            : 0;
        const netCostForHosts = Number((totalRealCost - totalCollected).toFixed(2));

        return {
            refYear,
            refEd,
            totalRealCost,
            totalPlannedCost,
            totalEstimatedCost,
            realCostPerAdult,
            estimatedCostPerAdult,
            byStore,
            byCategory,
            storeWarnings,
            unlinkedReceipts,
            otherUnlinkedCost: Number(otherUnlinkedCost.toFixed(2)),
            logisticsRealCost: Number(logisticsRealCost.toFixed(2)),
            logisticsPurchases,
            isSplitEnabled,
            eligibleAdults,
            payingGuests,
            hostAssumedAmount,
            amountToSplit,
            suggestedQuota,
            manualQuota,
            effectiveQuota,
            expectedFromGuests,
            totalCollected,
            pendingToCollect,
            netCostForHosts
        };
    },

    computeDelegationAlerts: (sl) => {
        const notAttendingMap = new Map();
        (sl.guests || []).forEach(g => {
            if (g.attendanceStatus === 'NOT_ATTENDING') notAttendingMap.set(g.id, g.name);
        });
        if (notAttendingMap.size === 0) return [];

        const alerts = [];
        (sl.items || []).forEach(it => {
            if (it.status === 'SKIPPED') return;
            if (it.delegatedGuestId && notAttendingMap.has(it.delegatedGuestId)) {
                alerts.push(`🛒 <b>${core.escapeHtml(notAttendingMap.get(it.delegatedGuestId))}</b> consta com a «No ve» però té delegat <b>${core.escapeHtml(it.name)}</b>.`);
            }
        });
        (sl.logistics || []).forEach(lg => {
            (lg.loans || []).forEach(ln => {
                if (ln.loanStatus === 'CANCELLED' || ln.loanStatus === 'COLLECTED' || ln.loanStatus === 'RETURNED') return;
                if (ln.providerGuestId && notAttendingMap.has(ln.providerGuestId)) {
                    alerts.push(`🪑 <b>${core.escapeHtml(notAttendingMap.get(ln.providerGuestId))}</b> consta com a «No ve» però té assignat el préstec de <b>${core.escapeHtml(lg.name)} (${ln.qty})</b>.`);
                }
            });
        });
        return alerts;
    },

    /* --- [4] MUNTATGE DEL DOM, CAPÇALERA D'EDICIÓ I NAVEGACIÓ PC / MÒBIL --- */
    mount: () => {
        const sec = document.getElementById(santaLluciaView.sectionId);
        if (sec) {
            sec.innerHTML = `
                <div id="slSummaryHeader" class="sl-summary-card"></div>

                <div class="sl-nav-bar">
                    <div class="gifts-mode-switch sl-nav-pc" role="tablist" aria-label="Vista Santa Llúcia PC">
                        <button type="button" id="slPcBtnBoard" class="gifts-mode-btn active" onclick="app.views.santallucia.setPcView('board')">📋 Panell del Dinar (Assistents · Compres · Logística)</button>
                        <button type="button" id="slPcBtnExpenses" class="gifts-mode-btn" onclick="app.views.santallucia.setPcView('expenses')">💶 Despeses i Escandall</button>
                    </div>

                    <div class="gifts-mode-switch sl-nav-mobile" role="tablist" aria-label="Sub-pestanyes Santa Llúcia">
                        <button type="button" id="slMobBtnGuests" class="gifts-mode-btn active" onclick="app.views.santallucia.setActiveTab('guests')">👥 Assistents</button>
                        <button type="button" id="slMobBtnShopping" class="gifts-mode-btn" onclick="app.views.santallucia.setActiveTab('shopping')">🛒 Compres</button>
                        <button type="button" id="slMobBtnLogistics" class="gifts-mode-btn" onclick="app.views.santallucia.setActiveTab('logistics')">🪑 Logística</button>
                        <button type="button" id="slMobBtnExpenses" class="gifts-mode-btn" onclick="app.views.santallucia.setActiveTab('expenses')">💶 Despeses</button>
                    </div>
                </div>

                <input type="file" id="slImportFileInput" accept=".json" class="hidden" onchange="app.views.santallucia.handleImportFile(event)">

                <div id="slWorkspace" class="sl-workspace" data-pc-view="board" data-mobile-tab="guests">
                    <div class="sl-board-grid">
                        <section id="slColGuests" class="sl-panel sl-panel-guests"></section>

                        <section id="slColShopping" class="sl-panel sl-panel-shopping">
                            <div class="sl-panel-head">
                                <div class="sl-panel-title-wrap">
                                    <span class="sl-panel-title">🛒 Menjar i Compres</span>
                                    <span id="slShopHeaderBadge" class="econ-count-badge">0</span>
                                </div>
                                <div class="sl-panel-actions">
                                    <button type="button" class="sl-btn-sm secondary" onclick="app.views.santallucia.openStoreModal(null)" title="Crear nou comerç">+ Botiga</button>
                                    <button type="button" class="sl-btn-sm" onclick="app.views.santallucia.openItemModal(null)">+ Ítem</button>
                                </div>
                            </div>

                            <div class="sl-shop-toolbar">
                                <div class="sl-shop-bar-row">
                                    <div class="gifts-mode-switch">
                                        <button type="button" id="slGrpBtnStore" class="gifts-mode-btn active" onclick="app.views.santallucia.setShopGroup('store')">🏪 Botiga</button>
                                        <button type="button" id="slGrpBtnCategory" class="gifts-mode-btn" onclick="app.views.santallucia.setShopGroup('category')">🍽️ Categoria</button>
                                        <button type="button" id="slGrpBtnStatus" class="gifts-mode-btn" onclick="app.views.santallucia.setShopGroup('status')">📋 Estat</button>
                                    </div>
                                    <div class="gifts-bar-actions">
                                        <button type="button" id="slShopFiltersBtn" class="filters-toggle-btn" onclick="app.views.santallucia.toggleShopFilters()">
                                            🔍 Filtres <span id="slShopFilterCount" class="filter-count-badge hidden">0</span> <span id="slShopFiltersCaret">▾</span>
                                        </button>
                                        <button type="button" id="slShopClearQuickBtn" class="clear-filters-btn hidden" onclick="app.views.santallucia.clearShopFilters()" title="Netejar filtres">✕</button>
                                    </div>
                                </div>

                                <div id="slShopFiltersDrawer" class="gifts-filters-drawer collapsed">
                                    <input type="text" id="slShopSearchInput" class="gifts-search-input" style="width:100%; margin-bottom:8px;" placeholder="🔍 Buscar producte, botiga, delegat o nota..." oninput="app.views.santallucia.onShopSearch(this.value)">
                                    <div class="filter-pills-row">
                                        <button type="button" id="slFlagHideBought" class="filter-pill" onclick="app.views.santallucia.toggleShopFlag('hideBought')">🙈 Amagar comprats</button>
                                        <button type="button" id="slFlagHideSkipped" class="filter-pill" onclick="app.views.santallucia.toggleShopFlag('hideSkipped')">🚫 Amagar «No demanem»</button>
                                        <button type="button" id="slFlagOnlyDelegated" class="filter-pill" onclick="app.views.santallucia.toggleShopFlag('onlyDelegated')">🤝 Només delegats</button>
                                        <button type="button" id="slFlagBalanceMode" class="filter-pill" onclick="app.views.santallucia.toggleShopFlag('balanceMode')">📝 Mode Balanç Post-Dinar</button>
                                    </div>
                                </div>
                            </div>

                            <div id="slShoppingListBody" class="sl-shopping-body"></div>
                        </section>

                        <section id="slColLogistics" class="sl-panel sl-panel-logistics"></section>
                    </div>

                    <section id="slColExpenses" class="sl-panel sl-panel-expenses"></section>
                </div>
            `;
        }

        if (!document.getElementById('slModal')) {
            const modalEl = document.createElement('div');
            modalEl.id = 'slModal';
            modalEl.className = 'modal modal-fullscreen-mobile';
            modalEl.innerHTML = `
                <div class="modal-content gift-modal-card sl-modal-card">
                    <div class="gift-modal-header">
                        <h2 id="slModalTitle">Santa Llúcia</h2>
                        <button type="button" class="modal-close-icon" onclick="app.closeModal('slModal')" aria-label="Tancar">✕</button>
                    </div>
                    <div id="slModalBody" class="gift-modal-body"></div>
                    <div class="gift-modal-footer">
                        <div class="gift-footer-secondary">
                            <button type="button" id="slModalDeleteBtn" class="danger-muted hidden" onclick="app.views.santallucia.deleteModalEntity()">🗑️ Eliminar</button>
                        </div>
                        <div class="gift-footer-primary">
                            <button type="button" class="btn-cancel-subtle" onclick="app.closeModal('slModal')">Cancel·lar</button>
                            <button type="button" id="slModalSaveBtn" class="btn-save-main" onclick="app.views.santallucia.saveModal()">Guardar</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modalEl);
        }

        if (!ALL_MODAL_IDS.includes('slModal')) {
            ALL_MODAL_IDS.push('slModal');
        }
    },

    setPcView: (view) => {
        santaLluciaView.pcView = view === 'expenses' ? 'expenses' : 'board';
        if (santaLluciaView.pcView === 'expenses') {
            santaLluciaView.mobileTab = 'expenses';
        } else if (santaLluciaView.mobileTab === 'expenses') {
            santaLluciaView.mobileTab = 'guests';
        }
        santaLluciaView.syncNavState();
        santaLluciaView.render();
    },

    setActiveTab: (tab) => {
        santaLluciaView.mobileTab = tab;
        santaLluciaView.pcView = (tab === 'expenses') ? 'expenses' : 'board';
        santaLluciaView.syncNavState();
        santaLluciaView.render();
    },

    syncNavState: () => {
        const ws = document.getElementById('slWorkspace');
        if (ws) {
            ws.dataset.pcView = santaLluciaView.pcView;
            ws.dataset.mobileTab = santaLluciaView.mobileTab;
        }
        document.getElementById('slPcBtnBoard')?.classList.toggle('active', santaLluciaView.pcView === 'board');
        document.getElementById('slPcBtnExpenses')?.classList.toggle('active', santaLluciaView.pcView === 'expenses');

        const tabMap = {
            guests: 'slMobBtnGuests',
            shopping: 'slMobBtnShopping',
            logistics: 'slMobBtnLogistics',
            expenses: 'slMobBtnExpenses'
        };
        Object.entries(tabMap).forEach(([k, btnId]) => {
            document.getElementById(btnId)?.classList.toggle('active', k === santaLluciaView.mobileTab);
        });
    },

    /* --- [5] RENDERITZAT DELS 4 SUBMÒDULS --- */
    render: () => {
        const sl = santaLluciaView.getData();
        const counters = santaLluciaView.computeGuestCounters(sl);
        const logMetrics = (sl.logistics || []).map(lg => ({
            lg,
            m: santaLluciaView.computeLogisticsMetrics(lg, sl, counters)
        }));
        const fin = santaLluciaView.computeFinancials(sl, counters);
        const delivAlerts = santaLluciaView.computeDelegationAlerts(sl);

        santaLluciaView.syncNavState();
        santaLluciaView.renderHeader(sl, counters, logMetrics, delivAlerts);
        santaLluciaView.renderGuestsPanel(sl, counters);
        santaLluciaView.renderShoppingToolbarState();
        santaLluciaView.renderShoppingListOnly(sl, counters);
        santaLluciaView.renderLogisticsPanel(sl, counters, logMetrics);
        santaLluciaView.renderExpensesPanel(sl, counters, fin);
    },

    renderHeader: (sl, counters, logMetrics, delivAlerts) => {
        const headerEl = document.getElementById('slSummaryHeader');
        if (!headerEl) return;

        const ed = sl.edition;
        const year = ed.year || core.getChristmasYear();
        const dateBadge = ed.eventDate
            ? `<span class="advent-kids-pill">📅 ${core.escapeHtml(core.formatShortDate(ed.eventDate))}</span>`
            : '';

        const activeShopItems = (sl.items || []).filter(it => it.status !== 'SKIPPED');
        const doneShopItems = activeShopItems.filter(it => it.status === 'BOUGHT_RECEIVED' || it.status === 'ALREADY_HAVE');

        const logNeedsAction = logMetrics.filter(x => x.m.statusKey === 'NEEDS_ACTION').length;
        const logNeedsCount = logMetrics.filter(x => x.m.statusKey === 'NEEDS_COUNT').length;

        let logChipHtml = `<span class="advent-stat-chip" style="background:#d4efdf; color:#1e8449;">🪑 Parament OK</span>`;
        if (logNeedsAction > 0) {
            logChipHtml = `<span class="advent-stat-chip" style="background:#fdecea; color:var(--c-red);">🪑 Faltant en ${logNeedsAction}</span>`;
        } else if (logNeedsCount > 0) {
            logChipHtml = `<span class="advent-stat-chip" style="background:#fef9e7; color:#9a7d0a;">🪑 ${logNeedsCount} per comptar</span>`;
        } else if (logMetrics.length === 0) {
            logChipHtml = `<span class="advent-stat-chip">🪑 0 parament</span>`;
        }

        const babiesText = counters.confirmedBabies > 0 ? ` · +${counters.confirmedBabies} bebè${counters.confirmedBabies > 1 ? 's' : ''}` : '';
        const dessertChip = counters.dessertCoffeeCount > 0
            ? `<span class="advent-stat-chip" style="background:#ebf5fb; color:#1f618d;">☕ Postres: ${counters.dessertCoffeeCount}</span>`
            : '';
        const pendingChip = counters.pendingCount > 0
            ? `<span class="advent-stat-chip" style="background:#fdebd0; color:#b9770e;">⏳ Pendents: ${counters.pendingCount}</span>`
            : '';

        const isEmptyModule = !santaLluciaView.hasContent();
        const emptyOnboardingHtml = isEmptyModule ? `
            <div class="sl-onboarding-box">
                <div>
                    <b>🍲 Mòdul de Santa Llúcia a punt</b>
                    <div class="cfg-hint" style="margin-top:2px;">Pots importar un fitxer JSON amb les dades inicials i l'històric o començar a afegir assistents, botigues i compres manualment.</div>
                </div>
                <button type="button" class="sl-btn-sm" onclick="app.views.santallucia.triggerImportFile()">📂 Importar JSON</button>
            </div>
        ` : '';

        const notesBanner = (ed.generalNotes && ed.generalNotes.trim())
            ? `<div class="sl-general-note">📌 ${core.escapeHtml(ed.generalNotes.trim())}</div>`
            : '';

        const alertsHtml = delivAlerts.length > 0
            ? `<div class="sl-alert-box">${delivAlerts.map(a => `<div>⚠️ ${a}</div>`).join('')}</div>`
            : '';

        headerEl.innerHTML = `
            <div class="advent-summary-top">
                <div class="sl-header-title-group">
                    <span class="advent-summary-title">🍲 Dinar de Santa Llúcia ${core.escapeHtml(year)}</span>
                    ${dateBadge}
                    <span class="econ-tag-pill">Base escalat: ${core.escapeHtml(ed.defaultReferenceYear || 2024)}</span>
                </div>
                <button type="button" class="sl-cfg-btn" onclick="app.views.santallucia.openEditionModal()" title="Configuració de l'edició i Importar/Exportar JSON">⚙️ Edició i Dades</button>
            </div>
            <div class="advent-stats-row">
                <span class="advent-stat-chip" style="background:#d4efdf; color:#1e8449;">🍽️ A taula: ${counters.totalDiners} (${counters.confirmedAdults} ad. + ${counters.confirmedChildren} nens${babiesText})</span>
                ${dessertChip}
                ${pendingChip}
                <span class="advent-stat-chip">🛒 Compres: ${doneShopItems.length}/${activeShopItems.length}</span>
                ${logChipHtml}
            </div>
            ${notesBanner}
            ${alertsHtml}
            ${emptyOnboardingHtml}
        `;
    },

    /* --- 5.1. Submòdul Assistents --- */
    renderGuestsPanel: (sl, counters) => {
        const panel = document.getElementById('slColGuests');
        if (!panel) return;

        let guests = (sl.guests || []).slice().sort((a, b) => {
            if (Boolean(b.isHost) !== Boolean(a.isHost)) return b.isHost ? 1 : -1;
            const pOrder = { ADULT: 1, CHILD: 2, BABY: 3 };
            const pDiff = (pOrder[a.profileType] || 9) - (pOrder[b.profileType] || 9);
            if (pDiff !== 0) return pDiff;
            return (a.name || '').localeCompare(b.name || '', 'ca');
        });

        if (santaLluciaView.guestNotesOnly) {
            guests = guests.filter(g => g.notes && g.notes.trim());
        }

        const groups = [
            { key: 'CONFIRMED', title: '✅ Confirmats', items: guests.filter(g => g.attendanceStatus === 'CONFIRMED') },
            { key: 'DESSERT_COFFEE_ONLY', title: '☕ Només postres/cafè', items: guests.filter(g => g.attendanceStatus === 'DESSERT_COFFEE_ONLY') },
            { key: 'PENDING', title: '⏳ Pendents', items: guests.filter(g => g.attendanceStatus === 'PENDING') },
            { key: 'NOT_ATTENDING', title: '❌ No venen', items: guests.filter(g => g.attendanceStatus === 'NOT_ATTENDING'), collapsible: true }
        ];

        const delegatedNotAttendingIds = new Set();
        (sl.items || []).forEach(it => {
            if (it.status !== 'SKIPPED' && it.delegatedGuestId) delegatedNotAttendingIds.add(it.delegatedGuestId);
        });
        (sl.logistics || []).forEach(lg => {
            (lg.loans || []).forEach(ln => {
                if (ln.loanStatus !== 'CANCELLED' && ln.loanStatus !== 'COLLECTED' && ln.loanStatus !== 'RETURNED' && ln.providerGuestId) {
                    delegatedNotAttendingIds.add(ln.providerGuestId);
                }
            });
        });

        let groupsHtml = '';
        if (sl.guests.length === 0) {
            groupsHtml = `<div class="person-empty-msg">Encara no hi ha assistents. Prem «+ Convidat» o importa el fitxer JSON.</div>`;
        } else {
            groups.forEach(grp => {
                if (grp.items.length === 0 && grp.key !== 'CONFIRMED') return;

                if (grp.collapsible) {
                    const isOpen = santaLluciaView.showNotAttending;
                    groupsHtml += `
                        <div class="sl-guest-group">
                            <button type="button" class="sl-guest-group-toggle" onclick="app.views.santallucia.toggleNotAttendingGroup()">
                                <span>${isOpen ? '▾' : '▸'} ${grp.title}</span>
                                <span class="econ-count-badge sm">${grp.items.length}</span>
                            </button>
                            ${isOpen ? `<div class="sl-guest-list">${grp.items.map(g => santaLluciaView.buildGuestRowHtml(g, delegatedNotAttendingIds)).join('')}</div>` : ''}
                        </div>
                    `;
                    return;
                }

                groupsHtml += `
                    <div class="sl-guest-group">
                        <div class="sl-guest-group-head">
                            <span>${grp.title}</span>
                            <span class="econ-count-badge sm">${grp.items.length}</span>
                        </div>
                        ${grp.items.length === 0
                            ? `<div class="econ-empty-sub">Cap convidat en aquest grup.</div>`
                            : `<div class="sl-guest-list">${grp.items.map(g => santaLluciaView.buildGuestRowHtml(g, delegatedNotAttendingIds)).join('')}</div>`
                        }
                    </div>
                `;
            });
        }

        panel.innerHTML = `
            <div class="sl-panel-head">
                <div class="sl-panel-title-wrap">
                    <span class="sl-panel-title">👥 Assistents</span>
                    <span class="econ-count-badge">${counters.totalDiners} a taula</span>
                </div>
                <button type="button" class="sl-btn-sm" onclick="app.views.santallucia.openGuestModal(null)">+ Convidat</button>
            </div>

            <div class="sl-guest-subbar">
                <span class="cfg-hint">${counters.confirmedAdults} ad. · ${counters.confirmedChildren} nens${counters.confirmedBabies > 0 ? ` · ${counters.confirmedBabies} bebès` : ''}</span>
                <button type="button" class="filter-pill ${santaLluciaView.guestNotesOnly ? 'active' : ''}" onclick="app.views.santallucia.toggleGuestNotesFilter()">
                    📝 Notes / Al·lèrgies (${counters.notesCount})
                </button>
            </div>

            ${groupsHtml}
        `;
    },

    buildGuestRowHtml: (g, delegatedIds) => {
        const prof = PROFILE_META[g.profileType] || PROFILE_META.ADULT;
        const att = ATTENDANCE_META[g.attendanceStatus] || ATTENDANCE_META.PENDING;
        const hostTag = g.isHost ? `<span class="sl-mini-tag host">🏠 Amf.</span>` : '';
        const profTag = g.profileType !== 'ADULT' ? `<span class="sl-mini-tag prof">${prof.short}</span>` : '';
        const warnDeleg = (g.attendanceStatus === 'NOT_ATTENDING' && delegatedIds.has(g.id))
            ? `<span class="sl-mini-tag warn" title="Té delegacions actives!">⚠️ Delegació</span>`
            : '';
        const noteHtml = (g.notes && g.notes.trim())
            ? `<div class="sl-guest-note">📝 ${core.escapeHtml(g.notes.trim())}</div>`
            : '';

        const safeId = g.id.replace(/'/g, "\\'");

        return `
            <div class="sl-guest-row ${att.cls}" onclick="app.views.santallucia.openGuestModal('${safeId}')">
                <div class="sl-guest-main">
                    <div class="sl-guest-name-line">
                        <span>${prof.icon}</span>
                        <span class="sl-guest-name">${core.escapeHtml(g.name)}</span>
                        ${hostTag}
                        ${profTag}
                        ${warnDeleg}
                    </div>
                    ${noteHtml}
                </div>
                <div class="sl-guest-status-wrap" onclick="event.stopPropagation()">
                    <select class="sl-status-select ${att.cls}" aria-label="Estat d'assistència" onchange="app.views.santallucia.quickGuestStatus('${safeId}', this.value)">
                        <option value="CONFIRMED" ${g.attendanceStatus === 'CONFIRMED' ? 'selected' : ''}>✅ Confirmat</option>
                        <option value="DESSERT_COFFEE_ONLY" ${g.attendanceStatus === 'DESSERT_COFFEE_ONLY' ? 'selected' : ''}>☕ Postres</option>
                        <option value="PENDING" ${g.attendanceStatus === 'PENDING' ? 'selected' : ''}>⏳ Pendent</option>
                        <option value="NOT_ATTENDING" ${g.attendanceStatus === 'NOT_ATTENDING' ? 'selected' : ''}>❌ No ve</option>
                    </select>
                </div>
            </div>
        `;
    },

    /* --- 5.2. Submòdul Menjar i Compres --- */
    renderShoppingToolbarState: () => {
        ['Store', 'Category', 'Status'].forEach(g => {
            const lower = g.toLowerCase();
            document.getElementById('slGrpBtn' + g)?.classList.toggle('active', santaLluciaView.shopGroup === lower);
        });

        document.getElementById('slFlagHideBought')?.classList.toggle('active', santaLluciaView.hideBought);
        document.getElementById('slFlagHideSkipped')?.classList.toggle('active', santaLluciaView.hideSkipped);
        document.getElementById('slFlagOnlyDelegated')?.classList.toggle('active', santaLluciaView.onlyDelegated);
        document.getElementById('slFlagBalanceMode')?.classList.toggle('active', santaLluciaView.balanceMode);

        const drawer = document.getElementById('slShopFiltersDrawer');
        const caret = document.getElementById('slShopFiltersCaret');
        if (drawer) drawer.classList.toggle('collapsed', !santaLluciaView.shopFiltersOpen);
        if (caret) caret.innerText = santaLluciaView.shopFiltersOpen ? '▴' : '▾';

        const activeFilters =
            (santaLluciaView.shopSearch.trim() ? 1 : 0) +
            (santaLluciaView.hideBought ? 1 : 0) +
            (santaLluciaView.hideSkipped ? 1 : 0) +
            (santaLluciaView.onlyDelegated ? 1 : 0) +
            (santaLluciaView.balanceMode ? 1 : 0);

        const badge = document.getElementById('slShopFilterCount');
        const btn = document.getElementById('slShopFiltersBtn');
        const clearBtn = document.getElementById('slShopClearQuickBtn');
        if (badge) {
            badge.innerText = String(activeFilters);
            badge.classList.toggle('hidden', activeFilters === 0);
        }
        if (btn) btn.classList.toggle('has-active', activeFilters > 0);
        if (clearBtn) clearBtn.classList.toggle('hidden', activeFilters === 0);
    },

    renderShoppingListOnly: (slArg = null, countersArg = null) => {
        const sl = slArg || santaLluciaView.getData();
        const counters = countersArg || santaLluciaView.computeGuestCounters(sl);
        const bodyEl = document.getElementById('slShoppingListBody');
        if (!bodyEl) return;

        const storeMap = new Map((sl.stores || []).map(s => [s.id, s]));
        const storeReceiptsSet = new Set((sl.receipts || []).filter(r => r.storeId).map(r => r.storeId));
        const q = santaLluciaView.shopSearch.trim().toLowerCase();

        const enriched = (sl.items || []).map(item => ({
            item,
            store: storeMap.get(item.storeId) || null,
            m: santaLluciaView.computeItemMetrics(item, sl, counters)
        }));

        const filtered = enriched.filter(({ item, store, m }) => {
            if (santaLluciaView.balanceMode && item.status === 'SKIPPED') return false;
            if (santaLluciaView.hideSkipped && item.status === 'SKIPPED') return false;
            if (santaLluciaView.hideBought && (item.status === 'BOUGHT_RECEIVED' || item.status === 'ALREADY_HAVE')) return false;
            if (santaLluciaView.onlyDelegated && !m.delegatedLabel) return false;

            if (q) {
                const hay = [
                    item.name,
                    store?.name || '',
                    m.delegatedLabel,
                    item.orderPickupNotes || '',
                    item.postEventBalanceNotes || '',
                    m.balanceHistNote
                ].join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        const hdrBadge = document.getElementById('slShopHeaderBadge');
        if (hdrBadge) hdrBadge.innerText = String(filtered.length);

        if ((sl.items || []).length === 0 && (sl.stores || []).length === 0) {
            bodyEl.innerHTML = `<div class="person-empty-msg">Encara no hi ha productes ni comerços creats. Prem «+ Botiga» o «+ Ítem», o importa el JSON inicial.</div>`;
            return;
        }

        if (filtered.length === 0 && santaLluciaView.shopGroup !== 'store') {
            bodyEl.innerHTML = `<div class="person-empty-msg">Cap ítem coincideix amb els filtres seleccionats.</div>`;
            return;
        }

        let html = '';
        if (santaLluciaView.balanceMode) {
            html += `<div class="sl-balance-banner">📝 <b>Mode Balanç Post-Dinar actiu:</b> escriu directament a cada fila què ha sobrat o faltat (es desa sol).</div>`;
        }

        if (santaLluciaView.shopGroup === 'store') {
            const hasFilter = Boolean(q || santaLluciaView.onlyDelegated || santaLluciaView.hideBought || santaLluciaView.balanceMode);
            (sl.stores || []).forEach(store => {
                const groupItems = filtered.filter(x => x.item.storeId === store.id);
                if (groupItems.length === 0 && hasFilter) return;

                const allStoreActive = (sl.items || []).filter(it => it.storeId === store.id && it.status !== 'SKIPPED');
                const doneStoreCount = allStoreActive.filter(it => it.status === 'BOUGHT_RECEIVED' || it.status === 'ALREADY_HAVE').length;
                const proc = STORE_PROCUREMENT_META[store.procurementType] || STORE_PROCUREMENT_META.IN_STORE;
                const safeStoreId = store.id.replace(/'/g, "\\'");
                const orderNote = (store.editionOrderNotes && store.editionOrderNotes.trim())
                    ? `<div class="sl-store-note edition">📌 <b>Comanda enguany:</b> ${core.escapeHtml(store.editionOrderNotes.trim())}</div>`
                    : (store.defaultOrderNotes && store.defaultOrderNotes.trim()
                        ? `<div class="sl-store-note">ℹ️ ${core.escapeHtml(store.defaultOrderNotes.trim())}</div>`
                        : '');

                html += `
                    <div class="sl-shop-group">
                        <div class="sl-shop-group-head">
                            <div class="sl-shop-group-title-row" onclick="app.views.santallucia.openStoreModal('${safeStoreId}')" style="cursor:pointer;" title="Editar comerç i notes de comanda">
                                <span class="sl-shop-group-name">${proc.icon} ${core.escapeHtml(store.name)}</span>
                                <span class="econ-tag-pill">${proc.short}</span>
                                <span class="econ-count-badge sm">${doneStoreCount}/${allStoreActive.length}</span>
                                <span class="sl-edit-hint">✏️</span>
                            </div>
                            <div class="sl-store-quick-btns">
                                ${allStoreActive.length > 0 ? `
                                    <button type="button" class="sl-micro-btn" onclick="app.views.santallucia.bulkStoreStatus('${safeStoreId}', 'ORDERED')" title="Marcar pendents com a Encarregat">📦 Encarregat</button>
                                    <button type="button" class="sl-micro-btn" onclick="app.views.santallucia.bulkStoreStatus('${safeStoreId}', 'BOUGHT_RECEIVED')" title="Marcar actius com a Comprat">✅ Tot comprat</button>
                                ` : ''}
                                <button type="button" class="sl-micro-btn" onclick="app.views.santallucia.openReceiptModal(null, '${safeStoreId}')" title="Afegir tiquet global d'aquesta botiga">🧾 +Tiquet</button>
                                <button type="button" class="person-add-btn" onclick="app.views.santallucia.openItemModal(null, '${safeStoreId}', null)" title="Afegir ítem a ${core.escapeHtml(store.name)}">+</button>
                            </div>
                        </div>
                        ${orderNote}
                        <div class="sl-shop-items-list">
                            ${groupItems.length === 0
                                ? `<div class="econ-empty-sub">Cap ítem en aquest comerç.</div>`
                                : groupItems.map(entry => santaLluciaView.buildShoppingItemHtml(entry, false, storeReceiptsSet.has(store.id))).join('')
                            }
                        </div>
                    </div>
                `;
            });

            const unlinked = filtered.filter(x => !x.store);
            if (unlinked.length > 0) {
                html += `
                    <div class="sl-shop-group">
                        <div class="sl-shop-group-head">
                            <span class="sl-shop-group-name">❓ Sense comerç assignat</span>
                            <span class="econ-count-badge sm">${unlinked.length}</span>
                        </div>
                        <div class="sl-shop-items-list">
                            ${unlinked.map(entry => santaLluciaView.buildShoppingItemHtml(entry, false, false)).join('')}
                        </div>
                    </div>
                `;
            }

            if (!html) {
                html = `<div class="person-empty-msg">Cap ítem coincideix amb els filtres seleccionats.</div>`;
            }
        } else if (santaLluciaView.shopGroup === 'category') {
            ITEM_CATEGORIES_ORDER.forEach(catKey => {
                const groupItems = filtered.filter(x => (x.item.category || 'ALTRES') === catKey);
                if (groupItems.length === 0) return;
                const meta = ITEM_CATEGORY_META[catKey];
                html += `
                    <div class="sl-shop-group">
                        <div class="sl-shop-group-head">
                            <div class="sl-shop-group-title-row">
                                <span class="sl-shop-group-name">${meta.icon} ${meta.label}</span>
                                <span class="econ-count-badge sm">${groupItems.length}</span>
                            </div>
                            <button type="button" class="person-add-btn" onclick="app.views.santallucia.openItemModal(null, null, '${catKey}')" title="Afegir ítem a ${meta.label}">+</button>
                        </div>
                        <div class="sl-shop-items-list">
                            ${groupItems.map(entry => santaLluciaView.buildShoppingItemHtml(entry, true, entry.store ? storeReceiptsSet.has(entry.store.id) : false)).join('')}
                        </div>
                    </div>
                `;
            });
        } else {
            ITEM_STATUS_ORDER.forEach(stKey => {
                const groupItems = filtered.filter(x => x.item.status === stKey);
                if (groupItems.length === 0) return;
                const meta = ITEM_STATUS_META[stKey];
                html += `
                    <div class="sl-shop-group">
                        <div class="sl-shop-group-head">
                            <div class="sl-shop-group-title-row">
                                <span class="sl-shop-group-name">${meta.icon} ${meta.label}</span>
                                <span class="econ-count-badge sm">${groupItems.length}</span>
                            </div>
                        </div>
                        <div class="sl-shop-items-list">
                            ${groupItems.map(entry => santaLluciaView.buildShoppingItemHtml(entry, true, entry.store ? storeReceiptsSet.has(entry.store.id) : false)).join('')}
                        </div>
                    </div>
                `;
            }
            );
        }

        bodyEl.innerHTML = html;
    },

    buildShoppingItemHtml: ({ item, store, m }, showStorePill, storeHasGlobalReceipt) => {
        const stMeta = ITEM_STATUS_META[item.status] || ITEM_STATUS_META.PENDING;
        const isDone = item.status === 'BOUGHT_RECEIVED' || item.status === 'ALREADY_HAVE';
        const isSkipped = item.status === 'SKIPPED';
        const safeId = item.id.replace(/'/g, "\\'");

        const qtyBadge = (!isSkipped && m.effectiveQtyLabel)
            ? `<span class="sl-qty-pill ${item.isQtyManuallyOverridden ? 'is-manual' : ''}">${core.escapeHtml(m.effectiveQtyLabel)}</span>`
            : '';

        let priceHtml = '';
        if (!isSkipped && item.status !== 'ALREADY_HAVE') {
            if (m.actualPriceVal !== null && m.actualPriceVal > 0) {
                priceHtml = `<span class="sl-item-price is-real">${core.formatMoney(m.actualPriceVal)}</span>`;
            } else if (storeHasGlobalReceipt) {
                priceHtml = `<span class="sl-item-price is-receipt">🧾 Tiquet</span>`;
            } else if (m.effectiveEstimatedPrice !== null && m.effectiveEstimatedPrice > 0) {
                priceHtml = `<span class="sl-item-price is-est">~${core.formatMoney(m.effectiveEstimatedPrice)}</span>`;
            }
        }

        const storeTag = (showStorePill && store)
            ? `<span class="sl-mini-tag store">${core.escapeHtml(store.name)}</span>`
            : '';

        const catMeta = ITEM_CATEGORY_META[item.category] || ITEM_CATEGORY_META.ALTRES;
        const catTag = santaLluciaView.shopGroup !== 'category'
            ? `<span class="sl-mini-tag">${catMeta.icon} ${catMeta.label}</span>`
            : '';

        const delegTag = m.delegatedLabel
            ? `<span class="sl-mini-tag ${m.delegatedNotAttending ? 'warn' : 'deleg'}">🤝 ${core.escapeHtml(m.delegatedLabel)}${m.delegatedNotAttending ? ' (No ve!)' : ''}</span>`
            : '';

        const suggActionHtml = (!isSkipped && m.isOverriddenDiff && m.suggestedLabel)
            ? `<button type="button" class="sl-sugg-btn" onclick="event.stopPropagation(); app.views.santallucia.applySuggestedQty('${safeId}')">✨ Aplicar suggeriment: ${core.escapeHtml(m.suggestedLabel)}</button>`
            : '';

        let histLineHtml = '';
        if (!m.hasHistory) {
            histLineHtml = `<div class="sl-item-hist"><span class="sl-new-item-tag">🆕 Nou ítem</span></div>`;
        } else if (m.displayHistRec) {
            const hr = m.displayHistRec;
            const hrParts = [];
            if (hr.statusThatYear === 'SKIPPED') {
                hrParts.push(`Ref. ${hr.year}: No demanat`);
            } else {
                const qTxt = hr.qtyRawText || (hr.qtyNumeric ? `${santaLluciaView.formatQtyNum(hr.qtyNumeric)} ${hr.qtyUnit || ''}`.trim() : '');
                if (qTxt) hrParts.push(`Ref. ${hr.year}: ${qTxt}`);
                const pVal = santaLluciaView.parseNum(hr.price);
                if (pVal !== null && pVal > 0) hrParts.push(core.formatMoney(pVal));
                else if (hr.wasIncludedInStoreTotal) hrParts.push('tiquet');
            }
            if (m.balanceHistNote) hrParts.push(`«${m.balanceHistNote}»`);
            if (hrParts.length > 0) {
                histLineHtml = `<div class="sl-item-hist">📊 ${core.escapeHtml(hrParts.join(' · '))}</div>`;
            }
        }

        const pickupHtml = (item.orderPickupNotes && item.orderPickupNotes.trim())
            ? `<div class="sl-item-note">📌 ${core.escapeHtml(item.orderPickupNotes.trim())}</div>`
            : '';

        let balanceHtml = '';
        if (santaLluciaView.balanceMode) {
            balanceHtml = `
                <div class="sl-balance-input-wrap" onclick="event.stopPropagation()">
                    <input type="text" class="sl-balance-input" value="${core.escapeHtml(item.postEventBalanceNotes || '')}"
                        placeholder="Balanç d'enguany (ex: N'ha sobrat 1, Ok, Agafar-ne més...)"
                        onchange="app.views.santallucia.saveInlineBalanceNote('${safeId}', this.value)">
                </div>
            `;
        } else if (item.postEventBalanceNotes && item.postEventBalanceNotes.trim()) {
            balanceHtml = `<div class="sl-item-note balance">📝 Balanç: ${core.escapeHtml(item.postEventBalanceNotes.trim())}</div>`;
        }

        return `
            <div class="sl-item-card ${isDone ? 'is-done' : ''} ${isSkipped ? 'is-skipped' : ''}" onclick="app.views.santallucia.openItemModal('${safeId}')">
                <button type="button" class="sl-check-btn ${isDone ? 'checked' : ''}" onclick="event.stopPropagation(); app.views.santallucia.toggleItemBought('${safeId}')" title="${isDone ? 'Tornar a Pendent' : 'Marcar Comprat / Rebut'}">
                    ${isDone ? '✓' : ''}
                </button>
                <div class="sl-item-main">
                    <div class="sl-item-top">
                        <div class="sl-item-title-wrap">
                            <span class="sl-item-name">${core.escapeHtml(item.name)}</span>
                            ${qtyBadge}
                        </div>
                        <div class="sl-item-right">
                            ${priceHtml}
                            <span class="badge ${stMeta.cls}">${stMeta.icon} ${stMeta.label}</span>
                        </div>
                    </div>
                    <div class="sl-item-tags">
                        ${storeTag}
                        ${catTag}
                        ${delegTag}
                        ${suggActionHtml}
                    </div>
                    ${pickupHtml}
                    ${histLineHtml}
                    ${balanceHtml}
                </div>
            </div>
        `;
    },

    /* --- 5.3. Submòdul Logística i Parament --- */
    renderLogisticsPanel: (sl, counters, logMetrics) => {
        const panel = document.getElementById('slColLogistics');
        if (!panel) return;

        let listHtml = '';
        if (logMetrics.length === 0) {
            listHtml = `<div class="person-empty-msg">Encara no hi ha elements de logística i parament. Prem «+ Parament» o importa el JSON.</div>`;
        } else {
            listHtml = `<div class="sl-logistics-list">`;
            logMetrics.forEach(({ lg, m }) => {
                const safeLogId = lg.id.replace(/'/g, "\\'");
                const loans = lg.loans || [];

                const resetManualBtn = m.isManual
                    ? `<button type="button" class="sl-sugg-btn" onclick="event.stopPropagation(); app.views.santallucia.resetLogisticsAuto('${safeLogId}')">↺ Auto (${m.neededAuto ?? 0})</button>`
                    : '';

                const verifyBtn = !lg.isOwnedVerified
                    ? `<button type="button" class="sl-micro-btn" onclick="event.stopPropagation(); app.views.santallucia.markLogisticsVerified('${safeLogId}')">✅ Marcar comptat</button>`
                    : '';

                let loansHtml = '';
                if (loans.length > 0) {
                    loansHtml = `<div class="sl-loans-box" onclick="event.stopPropagation()">`;
                    loans.forEach(ln => {
                        const safeLoanId = ln.id.replace(/'/g, "\\'");
                        const lnMeta = LOAN_STATUS_META[ln.loanStatus] || LOAN_STATUS_META.TO_REQUEST;
                        const guestObj = ln.providerGuestId ? (sl.guests || []).find(g => g.id === ln.providerGuestId) : null;
                        const provLabel = guestObj ? guestObj.name : (ln.providerPerson || 'Extern');
                        const isGuestNo = Boolean(guestObj && guestObj.attendanceStatus === 'NOT_ATTENDING' && ln.loanStatus !== 'CANCELLED' && ln.loanStatus !== 'COLLECTED' && ln.loanStatus !== 'RETURNED');
                        const costVal = santaLluciaView.parseNum(ln.purchaseCost);
                        const costTag = (ln.sourceType === 'BUY' && costVal > 0) ? ` · <b>${core.formatMoney(costVal)}</b>` : '';

                        loansHtml += `
                            <div class="sl-loan-row ${ln.loanStatus === 'CANCELLED' ? 'is-cancelled' : ''}" onclick="app.views.santallucia.openLoanModal('${safeLogId}', '${safeLoanId}')">
                                <div class="sl-loan-info">
                                    <span>${ln.sourceType === 'BUY' ? '🛒' : '🤝'} <b>${core.escapeHtml(provLabel)}</b>: ${ln.qty} u.${costTag}</span>
                                    ${isGuestNo ? `<span class="sl-mini-tag warn">⚠️ No ve</span>` : ''}
                                    ${ln.pickupNotes ? `<div class="cfg-hint">${core.escapeHtml(ln.pickupNotes)}</div>` : ''}
                                </div>
                                <select class="sl-loan-select" onclick="event.stopPropagation()" onchange="app.views.santallucia.quickLoanStatus('${safeLogId}', '${safeLoanId}', this.value)">
                                    ${Object.entries(LOAN_STATUS_META).map(([k, v]) => `<option value="${k}" ${ln.loanStatus === k ? 'selected' : ''}>${v.icon} ${v.label}</option>`).join('')}
                                </select>
                            </div>
                        `;
                    });
                    loansHtml += `</div>`;
                }

                listHtml += `
                    <div class="sl-log-card status-${m.statusKey.toLowerCase()}" onclick="app.views.santallucia.openLogisticsModal('${safeLogId}')">
                        <div class="sl-log-top">
                            <span class="sl-log-name">${core.escapeHtml(lg.name)}</span>
                            <span class="badge delivery-badge ${m.statusCls}">${m.statusLabel}</span>
                        </div>
                        <div class="sl-log-stats">
                            <span>Calen: <b>${m.effectiveNeeded}</b>${m.isManual ? ' <i>(man.)</i>' : ''}</span>
                            <span>· Casa: <b>${m.ownedQty}</b></span>
                            ${m.missingQty > 0 ? `<span>· Falten: <b style="color:var(--c-red);">${m.missingQty}</b></span>` : ''}
                            ${m.coveredByLoans > 0 ? `<span>· Cobert: <b>${m.coveredByLoans}</b></span>` : ''}
                        </div>
                        ${lg.ownedDetails ? `<div class="cfg-hint">🏠 ${core.escapeHtml(lg.ownedDetails)}</div>` : ''}
                        ${lg.notes ? `<div class="sl-item-note">📝 ${core.escapeHtml(lg.notes)}</div>` : ''}
                        ${loansHtml}
                        <div class="sl-log-actions" onclick="event.stopPropagation()">
                            ${verifyBtn}
                            ${resetManualBtn}
                            <button type="button" class="sl-micro-btn" onclick="app.views.santallucia.openLoanModal('${safeLogId}', null)">+ Préstec / Compra</button>
                        </div>
                    </div>
                `;
            });
            listHtml += `</div>`;
        }

        panel.innerHTML = `
            <div class="sl-panel-head">
                <div class="sl-panel-title-wrap">
                    <span class="sl-panel-title">🪑 Logística i Parament</span>
                    <span class="econ-count-badge">${logMetrics.length}</span>
                </div>
                <button type="button" class="sl-btn-sm" onclick="app.views.santallucia.openLogisticsModal(null)">+ Parament</button>
            </div>
            ${listHtml}
        `;
    },

    /* --- 5.4. Submòdul Despeses, Escandall i Repartiment Opcional --- */
    renderExpensesPanel: (sl, counters, fin) => {
        const panel = document.getElementById('slColExpenses');
        if (!panel) return;

        const storeMap = new Map((sl.stores || []).map(s => [s.id, s]));
        const refCost = fin.refEd && santaLluciaView.parseNum(fin.refEd.totalCost) > 0
            ? santaLluciaView.parseNum(fin.refEd.totalCost)
            : null;
        const diffEst = Number((fin.totalRealCost - fin.totalEstimatedCost).toFixed(2));

        const warningsHtml = fin.storeWarnings.length > 0 ? `
            <div class="sl-alert-box">
                ${fin.storeWarnings.map(w => `
                    <div>ℹ️ <b>${core.escapeHtml(w.storeName)}:</b> computa el tiquet global (<b>${core.formatMoney(w.receiptSum)}</b>) per evitar duplicacions amb la suma d'ítems (${core.formatMoney(w.itemActualSum)} · dif. ${w.diff > 0 ? '+' : ''}${core.formatMoney(w.diff)}).</div>
                `).join('')}
            </div>
        ` : '';

        // Tiquets globals i despeses directes
        const receipts = (sl.receipts || []).slice().sort((a, b) => (b.expenseDate || '').localeCompare(a.expenseDate || ''));
        let receiptsHtml = '';
        if (receipts.length === 0 && fin.logisticsPurchases.length === 0) {
            receiptsHtml = `<div class="econ-empty-sub">Encara no hi ha tiquets globals ni compres de parament registrades (computen els preus reals entrats ítem per ítem).</div>`;
        } else {
            receiptsHtml = `<div class="sl-receipts-list">`;
            receipts.forEach(r => {
                const safeId = r.id.replace(/'/g, "\\'");
                const st = r.storeId ? storeMap.get(r.storeId) : null;
                const catMeta = r.category ? ITEM_CATEGORY_META[r.category] : null;
                receiptsHtml += `
                    <div class="econ-item-row" onclick="app.views.santallucia.openReceiptModal('${safeId}')">
                        <div class="econ-item-main">
                            <span class="econ-item-title">🧾 <b>${core.escapeHtml(r.concept || 'Tiquet')}</b></span>
                            ${st ? `<span class="sl-mini-tag store">${core.escapeHtml(st.name)}</span>` : `<span class="sl-mini-tag">Despesa directa</span>`}
                            ${catMeta ? `<span class="sl-mini-tag">${catMeta.icon} ${catMeta.label}</span>` : ''}
                            ${r.expenseDate ? `<span class="cfg-hint">${core.escapeHtml(core.formatShortDate(r.expenseDate))}</span>` : ''}
                        </div>
                        <div class="econ-item-price">${core.formatMoney(santaLluciaView.parseNum(r.amount) || 0)}</div>
                    </div>
                `;
            });
            fin.logisticsPurchases.forEach(lp => {
                const safeLogId = lp.logisticsId.replace(/'/g, "\\'");
                const safeLoanId = lp.loanId.replace(/'/g, "\\'");
                receiptsHtml += `
                    <div class="econ-item-row" onclick="app.views.santallucia.openLoanModal('${safeLogId}', '${safeLoanId}')">
                        <div class="econ-item-main">
                            <span class="econ-item-title">🪑 Compra parament: <b>${core.escapeHtml(lp.name)}</b>${lp.providerPerson ? ` (${core.escapeHtml(lp.providerPerson)})` : ''}</span>
                        </div>
                        <div class="econ-item-price">${core.formatMoney(lp.amount)}</div>
                    </div>
                `;
            });
            receiptsHtml += `</div>`;
        }

        // Escandall per Botiga
        const storeRows = fin.byStore.filter(s => s.realCost > 0 || s.plannedCost > 0);
        if (fin.logisticsRealCost > 0) {
            storeRows.push({
                storeName: '🪑 Compres de Logística / Parament',
                mode: 'LOGISTICS',
                realCost: fin.logisticsRealCost,
                plannedCost: 0
            });
        }
        if (fin.otherUnlinkedCost > 0) {
            storeRows.push({
                storeName: '🧾 Altres despeses directes',
                mode: 'DIRECT',
                realCost: fin.otherUnlinkedCost,
                plannedCost: 0
            });
        }

        const storeTableHtml = storeRows.length === 0
            ? `<div class="econ-empty-sub">Cap import registrat encara.</div>`
            : `
                <div class="sl-table-wrap">
                    <table class="sl-escandall-table">
                        <thead>
                            <tr>
                                <th>Botiga / Origen</th>
                                <th>Mode</th>
                                <th class="num">Real (€)</th>
                                <th class="num">%</th>
                                <th class="num">Previst (€)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${storeRows.map(s => {
                                const pct = fin.totalRealCost > 0 ? Math.round((s.realCost / fin.totalRealCost) * 100) : 0;
                                const modeLbl = s.mode === 'STORE_RECEIPT' ? `Tiquet (${s.receiptCount})`
                                    : (s.mode === 'ITEM_LEVEL' ? 'Per ítems' : 'Directe');
                                return `
                                    <tr>
                                        <td><b>${core.escapeHtml(s.storeName)}</b></td>
                                        <td><span class="econ-tag-pill">${modeLbl}</span></td>
                                        <td class="num"><b>${core.formatMoney(s.realCost)}</b></td>
                                        <td class="num">${fin.totalRealCost > 0 ? `${pct}%` : '—'}</td>
                                        <td class="num">${s.plannedCost > 0 ? core.formatMoney(s.plannedCost) : '—'}</td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;

        // Escandall per Categoria
        const catEntries = Object.entries(fin.byCategory)
            .filter(([, amt]) => Math.abs(amt) > 0.005)
            .sort((a, b) => b[1] - a[1]);

        const catTableHtml = catEntries.length === 0
            ? `<div class="econ-empty-sub">Quan entris preus reals o tiquets veuràs aquí el pes de cada partida.</div>`
            : `
                <div class="sl-cat-bars">
                    ${catEntries.map(([catKey, amt]) => {
                        const meta = ITEM_CATEGORY_META[catKey] || { icon: '📦', label: catKey };
                        const pct = fin.totalRealCost > 0 ? Math.max(0, Math.round((amt / fin.totalRealCost) * 100)) : 0;
                        return `
                            <div class="sl-cat-bar-item">
                                <div class="sl-cat-bar-top">
                                    <span>${meta.icon} <b>${core.escapeHtml(meta.label)}</b></span>
                                    <span><b>${core.formatMoney(amt)}</b> (${pct}%)</span>
                                </div>
                                <div class="ratio-bar-bg slim">
                                    <div class="ratio-bar-fill" style="width:${Math.min(100, pct)}%;"></div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;

        // Repartiment opcional post-dinar
        const hostValStr = fin.hostAssumedAmount > 0 ? String(fin.hostAssumedAmount).replace('.', ',') : '';
        const manualQuotaStr = fin.manualQuota !== null ? String(fin.manualQuota).replace('.', ',') : '';

        let splitBodyHtml = '';
        if (fin.isSplitEnabled) {
            splitBodyHtml = `
                <div class="sl-split-body">
                    <div class="modal-form-two-col">
                        <div>
                            <label class="cfg-label" style="margin-top:0;">Import fix assumit pels amfitrions (€):</label>
                            <input type="text" inputmode="decimal" value="${core.escapeHtml(hostValStr)}" placeholder="0,00 €"
                                onchange="app.views.santallucia.updateSplitSetting('hostAssumedAmount', this.value)">
                        </div>
                        <div>
                            <label class="cfg-label" style="margin-top:0;">
                                Quota manual per convidat (€):
                                ${fin.suggestedQuota !== null ? `<span class="cfg-hint">(Suggerida: ${core.formatMoney(fin.suggestedQuota)})</span>` : ''}
                            </label>
                            <div style="display:flex; gap:6px; align-items:center;">
                                <input type="text" inputmode="decimal" value="${core.escapeHtml(manualQuotaStr)}"
                                    placeholder="${fin.suggestedQuota !== null ? core.formatMoney(fin.suggestedQuota) : 'Automàtica'}"
                                    onchange="app.views.santallucia.updateSplitSetting('manualQuotaPerGuest', this.value)">
                                ${fin.manualQuota !== null ? `<button type="button" class="sl-btn-sm secondary" style="margin-top:8px;" onclick="app.views.santallucia.clearManualQuota()">Auto</button>` : ''}
                            </div>
                        </div>
                    </div>

                    <div class="sl-kpi-grid" style="margin-top:14px;">
                        <div class="sl-kpi-box">
                            <span class="sl-kpi-label">A repartir (${fin.payingGuests.length} pagadors)</span>
                            <span class="sl-kpi-val">${core.formatMoney(fin.amountToSplit)}</span>
                        </div>
                        <div class="sl-kpi-box">
                            <span class="sl-kpi-label">Quota efectiva / adult</span>
                            <span class="sl-kpi-val">${fin.effectiveQuota !== null ? core.formatMoney(fin.effectiveQuota) : '—'}</span>
                        </div>
                        <div class="sl-kpi-box">
                            <span class="sl-kpi-label">Cobrat / Previst</span>
                            <span class="sl-kpi-val" style="color:var(--c-green);">${core.formatMoney(fin.totalCollected)} <small>/ ${core.formatMoney(fin.expectedFromGuests)}</small></span>
                            ${fin.pendingToCollect > 0 ? `<span class="cfg-hint">Pendent: ${core.formatMoney(fin.pendingToCollect)}</span>` : ''}
                        </div>
                        <div class="sl-kpi-box highlight">
                            <span class="sl-kpi-label">Cost net amfitrions (sincro Nadal)</span>
                            <span class="sl-kpi-val" style="color:var(--c-red);">${core.formatMoney(fin.netCostForHosts)}</span>
                        </div>
                    </div>

                    <div class="sl-split-guests-wrap">
                        <div class="filter-group-label" style="margin-top:14px;">Estat de cobrament (adults confirmats no amfitrions):</div>
                        ${fin.eligibleAdults.length === 0
                            ? `<div class="econ-empty-sub">No hi ha cap convidat adult confirmat fora dels amfitrions.</div>`
                            : `<div class="sl-split-guest-list">
                                ${fin.eligibleAdults.map(g => {
                                    const safeId = g.id.replace(/'/g, "\\'");
                                    const isExempt = Boolean(g.isExemptFromSplit);
                                    const isPaid = g.paymentStatus === 'PAID';
                                    const paidVal = santaLluciaView.parseNum(g.paidAmount);
                                    const paidDisplay = paidVal !== null ? String(paidVal).replace('.', ',') : '';
                                    return `
                                        <div class="sl-split-guest-row ${isExempt ? 'is-exempt' : ''}">
                                            <div class="sl-split-guest-name">
                                                <b>${core.escapeHtml(g.name)}</b>
                                                <label class="sl-exempt-check">
                                                    <input type="checkbox" ${isExempt ? 'checked' : ''} onchange="app.views.santallucia.toggleGuestExempt('${safeId}')">
                                                    <span>Exempt</span>
                                                </label>
                                            </div>
                                            ${isExempt
                                                ? `<span class="econ-muted" style="font-size:0.82em;">Exempt de quota</span>`
                                                : `<div class="sl-split-guest-controls">
                                                    <input type="text" inputmode="decimal" class="sl-paid-input" value="${core.escapeHtml(paidDisplay)}"
                                                        placeholder="${fin.effectiveQuota !== null ? core.formatMoney(fin.effectiveQuota) : '0 €'}"
                                                        title="Import rebut (buit = quota efectiva)"
                                                        onchange="app.views.santallucia.updateGuestPaidAmount('${safeId}', this.value)">
                                                    <button type="button" class="sl-pay-btn ${isPaid ? 'paid' : ''}" onclick="app.views.santallucia.toggleGuestPaid('${safeId}')">
                                                        ${isPaid ? '✅ Pagat' : '⏳ Pendent'}
                                                    </button>
                                                </div>`
                                            }
                                        </div>
                                    `;
                                }).join('')}
                            </div>`
                        }
                    </div>
                </div>
            `;
        }

        panel.innerHTML = `
            <div class="sl-panel-head">
                <div class="sl-panel-title-wrap">
                    <span class="sl-panel-title">💶 Despeses, Escandall i Repartiment</span>
                </div>
                <button type="button" class="sl-btn-sm" onclick="app.views.santallucia.openReceiptModal(null, null)">+ Tiquet / Despesa</button>
            </div>

            <div class="sl-kpi-grid">
                <div class="sl-kpi-box">
                    <span class="sl-kpi-label">💰 Cost Total Real</span>
                    <span class="sl-kpi-val" style="color:var(--c-green-dark);">${core.formatMoney(fin.totalRealCost)}</span>
                    ${fin.isSplitEnabled && fin.totalCollected > 0 ? `<span class="cfg-hint">Net amfitrions: <b>${core.formatMoney(fin.netCostForHosts)}</b></span>` : `<span class="cfg-hint">Sincronitzat amb Control Econòmic</span>`}
                </div>
                <div class="sl-kpi-box">
                    <span class="sl-kpi-label">📊 Cost Total Estimat</span>
                    <span class="sl-kpi-val">${core.formatMoney(fin.totalEstimatedCost)}</span>
                    <span class="cfg-hint">Previst pendent: +${core.formatMoney(fin.totalPlannedCost)} · Dif: ${diffEst > 0 ? '+' : ''}${core.formatMoney(diffEst)}</span>
                </div>
                <div class="sl-kpi-box">
                    <span class="sl-kpi-label">👤 Cost Real / Adult (${counters.confirmedAdults})</span>
                    <span class="sl-kpi-val">${fin.realCostPerAdult !== null ? core.formatMoney(fin.realCostPerAdult) : '—'}</span>
                    <span class="cfg-hint">Estimat / adult: ${fin.estimatedCostPerAdult !== null ? core.formatMoney(fin.estimatedCostPerAdult) : '—'}</span>
                </div>
                <div class="sl-kpi-box">
                    <span class="sl-kpi-label">📅 Referència ${core.escapeHtml(fin.refYear)}</span>
                    <span class="sl-kpi-val">${refCost !== null ? core.formatMoney(refCost) : '—'}</span>
                    <span class="cfg-hint">${fin.refEd ? `${fin.refEd.dinersTotal} comensals (${fin.refEd.adultsCount} ad.)` : 'Sense referència'}</span>
                </div>
            </div>

            ${warningsHtml}

            <div class="sl-exp-two-col">
                <div class="sl-subcard">
                    <div class="sl-subcard-head">
                        <b>🧾 Tiquets Globals i Compres de Parament</b>
                        <button type="button" class="sl-micro-btn" onclick="app.views.santallucia.openReceiptModal(null, null)">+ Afegir tiquet</button>
                    </div>
                    <div class="cfg-hint" style="margin-bottom:8px;">Si afegeixes un tiquet global a una botiga, preval sobre els preus individuals d'aquella botiga per no duplicar mai imports.</div>
                    ${receiptsHtml}
                </div>

                <div class="sl-subcard">
                    <div class="sl-subcard-head">
                        <b>🍽️ Escandall per Categoria</b>
                    </div>
                    ${catTableHtml}
                </div>
            </div>

            <div class="sl-subcard" style="margin-top:14px;">
                <div class="sl-subcard-head">
                    <b>🏪 Escandall per Botiga / Proveïdor</b>
                </div>
                ${storeTableHtml}
            </div>

            <div class="sl-subcard sl-split-card" style="margin-top:14px;">
                <label class="sl-split-toggle">
                    <input type="checkbox" ${fin.isSplitEnabled ? 'checked' : ''} onchange="app.views.santallucia.toggleCostSplit(this.checked)">
                    <div>
                        <b>🤝 Repartir part del cost amb els convidats (post-dinar)</b>
                        <div class="cfg-hint">Per defecte desactivat (els amfitrions n'assumeixen el 100%). Si ho actives, el Control Econòmic global reflectirà el vostre cost net.</div>
                    </div>
                </label>
                ${splitBodyHtml}
            </div>
        `;
    },

    /* --- [6] ACCIONS RÀPIDES INLINE --- */
    quickGuestStatus: (guestId, newStatus) => {
        const sl = santaLluciaView.getData();
        const g = sl.guests.find(x => x.id === guestId);
        if (!g || g.attendanceStatus === newStatus) return;
        g.attendanceStatus = newStatus;
        g.updatedAt = Date.now();
        core.saveLocal();
        core.renderAll();
    },

    toggleGuestNotesFilter: () => {
        santaLluciaView.guestNotesOnly = !santaLluciaView.guestNotesOnly;
        santaLluciaView.render();
    },

    toggleNotAttendingGroup: () => {
        santaLluciaView.showNotAttending = !santaLluciaView.showNotAttending;
        santaLluciaView.render();
    },

    setShopGroup: (mode) => {
        santaLluciaView.shopGroup = mode;
        santaLluciaView.renderShoppingToolbarState();
        santaLluciaView.renderShoppingListOnly();
    },

    toggleShopFilters: () => {
        santaLluciaView.shopFiltersOpen = !santaLluciaView.shopFiltersOpen;
        santaLluciaView.renderShoppingToolbarState();
    },

    onShopSearch: (val) => {
        santaLluciaView.shopSearch = val || '';
        santaLluciaView.renderShoppingToolbarState();
        santaLluciaView.renderShoppingListOnly();
    },

    toggleShopFlag: (flag) => {
        santaLluciaView[flag] = !santaLluciaView[flag];
        santaLluciaView.renderShoppingToolbarState();
        santaLluciaView.renderShoppingListOnly();
    },

    clearShopFilters: () => {
        santaLluciaView.shopSearch = '';
        santaLluciaView.hideBought = false;
        santaLluciaView.hideSkipped = false;
        santaLluciaView.onlyDelegated = false;
        santaLluciaView.balanceMode = false;
        const inp = document.getElementById('slShopSearchInput');
        if (inp) inp.value = '';
        santaLluciaView.renderShoppingToolbarState();
        santaLluciaView.renderShoppingListOnly();
    },

    toggleItemBought: (itemId) => {
        const sl = santaLluciaView.getData();
        const it = sl.items.find(x => x.id === itemId);
        if (!it) return;
        const isDone = it.status === 'BOUGHT_RECEIVED' || it.status === 'ALREADY_HAVE';
        it.status = isDone ? 'PENDING' : 'BOUGHT_RECEIVED';
        it.updatedAt = Date.now();
        core.saveLocal();
        core.renderAll();
    },

    applySuggestedQty: (itemId) => {
        const sl = santaLluciaView.getData();
        const it = sl.items.find(x => x.id === itemId);
        if (!it) return;
        const counters = santaLluciaView.computeGuestCounters(sl);
        const m = santaLluciaView.computeItemMetrics(it, sl, counters);
        it.isQtyManuallyOverridden = false;
        it.plannedQtyNumeric = m.suggestedQtyNumeric;
        it.plannedQtyDisplay = '';
        it.updatedAt = Date.now();
        core.saveLocal();
        core.renderAll();
    },

    saveInlineBalanceNote: (itemId, val) => {
        const sl = santaLluciaView.getData();
        const it = sl.items.find(x => x.id === itemId);
        if (!it) return;
        it.postEventBalanceNotes = (val || '').trim();
        it.updatedAt = Date.now();
        core.saveLocal();
    },

    bulkStoreStatus: (storeId, targetStatus) => {
        const sl = santaLluciaView.getData();
        const store = sl.stores.find(s => s.id === storeId);
        const candidates = sl.items.filter(it => {
            if (it.storeId !== storeId || it.status === 'SKIPPED' || it.status === 'ALREADY_HAVE') return false;
            if (targetStatus === 'ORDERED') return it.status === 'PENDING';
            return it.status !== 'BOUGHT_RECEIVED';
        });
        if (candidates.length === 0) return;

        const label = targetStatus === 'ORDERED' ? 'Encarregat' : 'Comprat / Rebut';
        if (!confirm(`Vols marcar ${candidates.length} ${candidates.length === 1 ? 'ítem actiu' : 'ítems actius'} de «${store?.name || 'aquesta botiga'}» com a «${label}»?`)) {
            return;
        }
        const now = Date.now();
        candidates.forEach(it => {
            it.status = targetStatus;
            it.updatedAt = now;
        });
        core.saveLocal();
        core.renderAll();
    },

    resetLogisticsAuto: (logId) => {
        const sl = santaLluciaView.getData();
        const lg = sl.logistics.find(x => x.id === logId);
        if (!lg) return;
        lg.neededQtyManual = null;
        lg.updatedAt = Date.now();
        core.saveLocal();
        core.renderAll();
    },

    markLogisticsVerified: (logId) => {
        const sl = santaLluciaView.getData();
        const lg = sl.logistics.find(x => x.id === logId);
        if (!lg) return;
        lg.isOwnedVerified = true;
        lg.updatedAt = Date.now();
        core.saveLocal();
        core.renderAll();
    },

    quickLoanStatus: (logId, loanId, newStatus) => {
        const sl = santaLluciaView.getData();
        const lg = sl.logistics.find(x => x.id === logId);
        if (!lg) return;
        const ln = (lg.loans || []).find(x => x.id === loanId);
        if (!ln) return;
        ln.loanStatus = newStatus;
        lg.updatedAt = Date.now();
        core.saveLocal();
        core.renderAll();
    },

    toggleCostSplit: (enabled) => {
        const sl = santaLluciaView.getData();
        sl.edition.isCostSplitEnabled = Boolean(enabled);
        sl.edition.updatedAt = Date.now();
        core.saveLocal();
        core.renderAll();
    },

    updateSplitSetting: (field, rawVal) => {
        const sl = santaLluciaView.getData();
        const parsed = santaLluciaView.parseNum(rawVal);
        sl.edition[field] = (parsed !== null && parsed >= 0) ? Number(parsed.toFixed(2)) : null;
        sl.edition.updatedAt = Date.now();
        core.saveLocal();
        core.renderAll();
    },

    clearManualQuota: () => {
        const sl = santaLluciaView.getData();
        sl.edition.manualQuotaPerGuest = null;
        sl.edition.updatedAt = Date.now();
        core.saveLocal();
        core.renderAll();
    },

    toggleGuestExempt: (guestId) => {
        const sl = santaLluciaView.getData();
        const g = sl.guests.find(x => x.id === guestId);
        if (!g) return;
        g.isExemptFromSplit = !g.isExemptFromSplit;
        g.updatedAt = Date.now();
        core.saveLocal();
        core.renderAll();
    },

    toggleGuestPaid: (guestId) => {
        const sl = santaLluciaView.getData();
        const g = sl.guests.find(x => x.id === guestId);
        if (!g) return;
        g.paymentStatus = g.paymentStatus === 'PAID' ? 'PENDING' : 'PAID';
        g.updatedAt = Date.now();
        core.saveLocal();
        core.renderAll();
    },

    updateGuestPaidAmount: (guestId, rawVal) => {
        const sl = santaLluciaView.getData();
        const g = sl.guests.find(x => x.id === guestId);
        if (!g) return;
        const parsed = santaLluciaView.parseNum(rawVal);
        g.paidAmount = (parsed !== null && parsed >= 0) ? Number(parsed.toFixed(2)) : null;
        if (g.paidAmount !== null && g.paidAmount > 0 && g.paymentStatus !== 'PAID') {
            g.paymentStatus = 'PAID';
        }
        g.updatedAt = Date.now();
        core.saveLocal();
        core.renderAll();
    },

    /* --- [7] MODAL DINÀMIC (#slModal) — CRUD COMPLET I IMPORT/EXPORT JSON --- */
    showModal: (title, bodyHtml, showDelete = false) => {
        document.getElementById('slModalTitle').innerText = title;
        document.getElementById('slModalBody').innerHTML = bodyHtml;
        document.getElementById('slModalDeleteBtn').classList.toggle('hidden', !showDelete);
        document.getElementById('slModal').style.display = 'block';
        document.getElementById('slModalBody')?.scrollTo(0, 0);
    },

    buildGuestSelectOptions: (selectedGuestId, emptyLabel) => {
        const sl = santaLluciaView.getData();
        let opts = `<option value="">${core.escapeHtml(emptyLabel)}</option>`;
        (sl.guests || []).slice().sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ca')).forEach(g => {
            const suffix = g.attendanceStatus === 'NOT_ATTENDING' ? ' (❌ No ve)' : '';
            opts += `<option value="${core.escapeHtml(g.id)}" ${selectedGuestId === g.id ? 'selected' : ''}>${core.escapeHtml(g.name)}${suffix}</option>`;
        });
        opts += `<option value="__EXTERNAL__" ${selectedGuestId === '__EXTERNAL__' ? 'selected' : ''}>✍️ Altra persona externa...</option>`;
        return opts;
    },

    /* --- 7.1. Configuració d'Edició + Import/Export JSON --- */
    openEditionModal: () => {
        const sl = santaLluciaView.getData();
        const ed = sl.edition;
        santaLluciaView.modalCtx = { type: 'edition' };

        const histYears = Object.keys(sl.historicalEditions || {}).sort((a, b) => Number(b) - Number(a));
        if (!histYears.includes(String(ed.defaultReferenceYear || 2024))) {
            histYears.unshift(String(ed.defaultReferenceYear || 2024));
        }

        const histOpts = histYears.map(y => {
            const h = sl.historicalEditions[y];
            const info = h ? ` (${h.dinersTotal} comensals: ${h.adultsCount} ad. + ${h.childrenCount} nens)` : '';
            return `<option value="${core.escapeHtml(y)}" ${String(ed.defaultReferenceYear) === String(y) ? 'selected' : ''}>Edició ${core.escapeHtml(y)}${core.escapeHtml(info)}</option>`;
        }).join('');

        santaLluciaView.showModal('⚙️ Configuració i Dades de Santa Llúcia', `
            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label" style="margin-top:0;">Any de l'edició actual:</label>
                    <input type="number" id="slEdYear" value="${core.escapeHtml(ed.year || core.getChristmasYear())}">
                </div>
                <div>
                    <label class="cfg-label" style="margin-top:0;">Data del dinar (Opcional):</label>
                    <input type="date" id="slEdDate" value="${core.escapeHtml(ed.eventDate || '')}">
                </div>
            </div>

            <label class="cfg-label">Edició històrica base per a l'escalat proporcional:</label>
            <select id="slEdRefYear">${histOpts}</select>

            <label class="cfg-label">Notes generals d'aquesta edició (Opcional):</label>
            <textarea id="slEdNotes" rows="3" placeholder="Ex: Hora de convocatòria, recordatoris generals...">${core.escapeHtml(ed.generalNotes || '')}</textarea>

            <div class="sl-data-io-box">
                <div style="font-weight:700; margin-bottom:4px;">📂 Càrrega i Còpia de Dades de Santa Llúcia (JSON)</div>
                <div class="cfg-hint" style="margin-bottom:10px;">Importa el fitxer llavor amb l'històric o exporta l'estat actual del mòdul. Es sincronitzarà automàticament amb el vostre <code>dades.json</code> privat.</div>
                <div style="display:flex; flex-wrap:wrap; gap:8px;">
                    <button type="button" class="sl-btn-sm" onclick="app.views.santallucia.triggerImportFile()">⬆️ Importar JSON Santa Llúcia</button>
                    <button type="button" class="sl-btn-sm secondary" onclick="app.views.santallucia.exportModuleJson()">⬇️ Exportar JSON Santa Llúcia</button>
                </div>
            </div>
        `, false);
    },

    triggerImportFile: () => {
        document.getElementById('slImportFileInput')?.click();
    },

    exportModuleJson: () => {
        const sl = santaLluciaView.getData();
        const payload = JSON.stringify({ santaLlucia: sl }, null, 2);
        const blob = new Blob([payload], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `santallucia_${sl.edition.year || core.getChristmasYear()}.json`;
        a.click();
    },

    handleImportFile: (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const parsed = JSON.parse(ev.target.result);
                const rawSl = parsed.santaLlucia ? parsed.santaLlucia : parsed;
                if (!rawSl || typeof rawSl !== 'object' || (!Array.isArray(rawSl.guests) && !Array.isArray(rawSl.items) && !Array.isArray(rawSl.stores))) {
                    alert("El fitxer seleccionat no té el format de dades de Santa Llúcia.");
                    return;
                }

                if (santaLluciaView.hasContent()) {
                    if (!confirm("Això carregarà les dades del fitxer JSON al mòdul de Santa Llúcia actual. Vols continuar?")) {
                        return;
                    }
                }

                const normalized = santaLluciaView.ensureData(rawSl);
                const now = Date.now();
                normalized.edition.updatedAt = now;

                const importedIds = new Set();
                ['guests', 'stores', 'items', 'logistics', 'receipts'].forEach(listKey => {
                    normalized[listKey].forEach(obj => {
                        obj.updatedAt = now;
                        if (obj.id) importedIds.add(obj.id);
                        if (listKey === 'logistics' && Array.isArray(obj.loans)) {
                            obj.loans.forEach(ln => { if (ln.id) importedIds.add(ln.id); });
                        }
                    });
                });

                if (Array.isArray(core.data.deletedIds)) {
                    core.data.deletedIds = core.data.deletedIds.filter(id => !importedIds.has(id));
                }

                core.data.santaLlucia = normalized;
                core.saveLocal();
                core.closeModal('slModal');
                core.renderAll();
            } catch (err) {
                alert("Error llegint el fitxer JSON: " + err.message);
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    },

    /* --- 7.2. Modal Assistent --- */
    openGuestModal: (guestId = null) => {
        const sl = santaLluciaView.getData();
        const existing = guestId ? sl.guests.find(x => x.id === guestId) : null;
        santaLluciaView.modalCtx = { type: 'guest', id: existing?.id || null };

        const g = existing || {
            name: '',
            profileType: 'ADULT',
            attendanceStatus: 'CONFIRMED',
            isHost: false,
            notes: ''
        };

        santaLluciaView.showModal(existing ? '✏️ Editar Assistent' : '👤 Nou Assistent', `
            <label class="cfg-label" style="margin-top:0;">Nom:</label>
            <input type="text" id="slGuestName" value="${core.escapeHtml(g.name)}" placeholder="Ex: Nom del convidat/da">

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">Perfil:</label>
                    <select id="slGuestProfile">
                        <option value="ADULT" ${g.profileType === 'ADULT' ? 'selected' : ''}>👤 Adult</option>
                        <option value="CHILD" ${g.profileType === 'CHILD' ? 'selected' : ''}>🧒 Nen/a (suma ració i parament)</option>
                        <option value="BABY" ${g.profileType === 'BABY' ? 'selected' : ''}>👶 Bebè (no suma racions)</option>
                    </select>
                </div>
                <div>
                    <label class="cfg-label">Estat d'assistència:</label>
                    <select id="slGuestStatus">
                        <option value="CONFIRMED" ${g.attendanceStatus === 'CONFIRMED' ? 'selected' : ''}>✅ Confirmat</option>
                        <option value="DESSERT_COFFEE_ONLY" ${g.attendanceStatus === 'DESSERT_COFFEE_ONLY' ? 'selected' : ''}>☕ Només postres/cafè</option>
                        <option value="PENDING" ${g.attendanceStatus === 'PENDING' ? 'selected' : ''}>⏳ Pendent</option>
                        <option value="NOT_ATTENDING" ${g.attendanceStatus === 'NOT_ATTENDING' ? 'selected' : ''}>❌ No ve</option>
                    </select>
                </div>
            </div>

            <label class="toggle-tracking" style="margin-top:14px;">
                <input type="checkbox" id="slGuestIsHost" ${g.isHost ? 'checked' : ''}>
                <span>🏠 <b>Amfitrió/na</b> (exclòs de cobraments si s'activa el repartiment)</span>
            </label>

            <label class="cfg-label">Notes, al·lèrgies o logística (Opcional):</label>
            <textarea id="slGuestNotes" rows="3" placeholder="Ex: Intolerància, trona, arriba una mica més tard...">${core.escapeHtml(g.notes || '')}</textarea>
        `, Boolean(existing));
    },

    /* --- 7.3. Modal Botiga / Comerç --- */
    openStoreModal: (storeId = null) => {
        const sl = santaLluciaView.getData();
        const existing = storeId ? sl.stores.find(x => x.id === storeId) : null;
        santaLluciaView.modalCtx = { type: 'store', id: existing?.id || null };

        const st = existing || {
            name: '',
            procurementType: 'IN_STORE',
            editionOrderNotes: '',
            defaultOrderNotes: ''
        };

        santaLluciaView.showModal(existing ? '🏪 Editar Comerç / Origen' : '🏪 Nou Comerç / Origen', `
            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label" style="margin-top:0;">Nom del comerç o origen:</label>
                    <input type="text" id="slStoreName" value="${core.escapeHtml(st.name)}" placeholder="Ex: Carnisseria, Supermercat, Pastisseria...">
                </div>
                <div>
                    <label class="cfg-label" style="margin-top:0;">Tipus d'aprovisionament:</label>
                    <select id="slStoreProc">
                        ${Object.entries(STORE_PROCUREMENT_META).map(([k, v]) => `<option value="${k}" ${st.procurementType === k ? 'selected' : ''}>${v.icon} ${v.label}</option>`).join('')}
                    </select>
                </div>
            </div>

            <label class="cfg-label">📌 Notes de comanda / recollida d'enguany:</label>
            <textarea id="slStoreEditionNotes" rows="2" placeholder="Ex: Encarregat, recollir dissabte a les 10h...">${core.escapeHtml(st.editionOrderNotes || '')}</textarea>

            <label class="cfg-label">ℹ️ Dades habituals del comerç (Opcional):</label>
            <textarea id="slStoreDefaultNotes" rows="2" placeholder="Ex: Adreça, telèfon, què s'hi demana habitualment...">${core.escapeHtml(st.defaultOrderNotes || '')}</textarea>
        `, Boolean(existing));
    },

    /* --- 7.4. Modal Ítem de Compra --- */
    openItemModal: (itemId = null, presetStoreId = null, presetCat = null) => {
        const sl = santaLluciaView.getData();
        const counters = santaLluciaView.computeGuestCounters(sl);
        const existing = itemId ? sl.items.find(x => x.id === itemId) : null;
        santaLluciaView.modalCtx = { type: 'item', id: existing?.id || null };

        const defaultStoreId = presetStoreId || sl.stores[0]?.id || '';
        const it = existing || {
            name: '',
            category: presetCat || 'ESCUDELLA',
            storeId: defaultStoreId,
            status: 'PENDING',
            scalingRule: 'MANUAL',
            plannedQtyNumeric: null,
            plannedQtyUnit: '',
            plannedQtyDisplay: '',
            isQtyManuallyOverridden: true,
            estimatedPrice: null,
            actualPrice: null,
            delegatedGuestId: null,
            delegatedPersonName: '',
            orderPickupNotes: '',
            postEventBalanceNotes: '',
            history: []
        };

        const m = santaLluciaView.computeItemMetrics(it, sl, counters);

        const storeOptions = (sl.stores || []).map(s =>
            `<option value="${core.escapeHtml(s.id)}" ${it.storeId === s.id ? 'selected' : ''}>${core.escapeHtml(s.name)}</option>`
        ).join('') || `<option value="">(Crea primer una botiga amb + Nova)</option>`;

        const delegSelectVal = it.delegatedGuestId
            ? it.delegatedGuestId
            : (it.delegatedPersonName ? '__EXTERNAL__' : '');

        const qtyNumVal = existing
            ? (m.effectiveQtyNumeric !== null ? String(m.effectiveQtyNumeric).replace('.', ',') : '')
            : '';
        const estVal = it.estimatedPrice !== null && it.estimatedPrice !== undefined && it.estimatedPrice !== ''
            ? String(it.estimatedPrice).replace('.', ',')
            : '';
        const actVal = it.actualPrice !== null && it.actualPrice !== undefined && it.actualPrice !== ''
            ? String(it.actualPrice).replace('.', ',')
            : '';

        const suggHintHtml = m.suggestedQtyNumeric !== null
            ? `<div class="sl-modal-sugg-bar">
                    <span>📐 Suggeriment escalat (${counters.totalDiners} com. / ${counters.confirmedAdults} ad.): <b>${core.escapeHtml(m.suggestedLabel)}</b></span>
                    <button type="button" class="sl-micro-btn" onclick="app.views.santallucia.applyModalSuggestedQty('${santaLluciaView.formatQtyNum(m.suggestedQtyNumeric)}')">Usar suggeriment</button>
               </div>`
            : '';

        const histBoxHtml = (it.history && it.history.length > 0) ? `
            <div class="sl-modal-hist-box">
                <div style="font-weight:700; margin-bottom:4px;">📊 Referències Històriques</div>
                ${it.history.slice().sort((a, b) => (b.year || 0) - (a.year || 0)).map(h => {
                    const p = santaLluciaView.parseNum(h.price);
                    const pStr = p > 0 ? core.formatMoney(p) : (h.wasIncludedInStoreTotal ? 'inclòs en tiquet' : '—');
                    const qStr = h.statusThatYear === 'SKIPPED' ? 'No demanat' : (h.qtyRawText || `${h.qtyNumeric || ''} ${h.qtyUnit || ''}`.trim() || '—');
                    return `<div class="sl-hist-line"><b>${h.year}:</b> ${core.escapeHtml(qStr)} · ${core.escapeHtml(pStr)}${h.balanceNote ? ` — <i>«${core.escapeHtml(h.balanceNote)}»</i>` : ''}</div>`;
                }).join('')}
            </div>
        ` : '';

        santaLluciaView.showModal(existing ? '✏️ Editar Ítem de Compra' : '🛒 Nou Ítem de Compra', `
            <label class="cfg-label" style="margin-top:0;">Producte / Ingredient:</label>
            <input type="text" id="slItemName" value="${core.escapeHtml(it.name)}" placeholder="Ex: Galets, Carn picada, Neules...">

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">Comerç / Origen:</label>
                    <div class="expense-cat-row">
                        <select id="slItemStore">${storeOptions}</select>
                        <button type="button" class="add-cat-btn" onclick="app.views.santallucia.toggleQuickStoreBox()">+ Nova</button>
                    </div>
                    <div id="slQuickStoreBox" class="sl-quick-store-box hidden">
                        <input type="text" id="slQuickStoreName" placeholder="Nom del nou comerç...">
                        <div style="display:flex; gap:6px; margin-top:6px;">
                            <select id="slQuickStoreProc" style="margin-top:0;">
                                ${Object.entries(STORE_PROCUREMENT_META).map(([k, v]) => `<option value="${k}">${v.icon} ${v.short}</option>`).join('')}
                            </select>
                            <button type="button" class="sl-btn-sm" onclick="app.views.santallucia.quickAddStoreFromItemModal()">Crear</button>
                        </div>
                    </div>
                </div>
                <div>
                    <label class="cfg-label">Categoria:</label>
                    <select id="slItemCategory">
                        ${ITEM_CATEGORIES_ORDER.map(k => `<option value="${k}" ${it.category === k ? 'selected' : ''}>${ITEM_CATEGORY_META[k].icon} ${ITEM_CATEGORY_META[k].label}</option>`).join('')}
                    </select>
                </div>
            </div>

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">Estat:</label>
                    <select id="slItemStatus">
                        ${ITEM_STATUS_ORDER.map(k => `<option value="${k}" ${it.status === k ? 'selected' : ''}>${ITEM_STATUS_META[k].icon} ${ITEM_STATUS_META[k].label}</option>`).join('')}
                    </select>
                </div>
                <div>
                    <label class="cfg-label">Regla d'escalat:</label>
                    <select id="slItemRule">
                        ${Object.entries(SCALING_RULE_META).map(([k, lbl]) => `<option value="${k}" ${it.scalingRule === k ? 'selected' : ''}>${core.escapeHtml(lbl)}</option>`).join('')}
                    </select>
                </div>
            </div>

            ${suggHintHtml}
            <input type="hidden" id="slItemOverridden" value="${it.isQtyManuallyOverridden ? '1' : '0'}">
            <input type="hidden" id="slItemOrigNum" value="${m.effectiveQtyNumeric ?? ''}">

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">Quantitat numèrica i Unitat:</label>
                    <div class="price-row">
                        <input type="text" inputmode="decimal" id="slItemQtyNum" value="${core.escapeHtml(qtyNumVal)}" placeholder="Ex: 4 o 0,75" oninput="document.getElementById('slItemOverridden').value='1'">
                        <input type="text" id="slItemQtyUnit" value="${core.escapeHtml(m.unit)}" placeholder="u, kg, ampolles, paquets...">
                    </div>
                </div>
                <div>
                    <label class="cfg-label">Format textual lliure (Opcional):</label>
                    <input type="text" id="slItemQtyDisplay" value="${core.escapeHtml(it.plannedQtyDisplay || '')}" placeholder="Ex: 1/4, 2 trad. + 1 picant..." oninput="if(this.value.trim()) document.getElementById('slItemOverridden').value='1'">
                </div>
            </div>

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">Preu real pagat (€) (Opcional):</label>
                    <input type="text" inputmode="decimal" id="slItemActPrice" value="${core.escapeHtml(actVal)}" placeholder="0,00 € (buit si va a tiquet global)">
                </div>
                <div>
                    <label class="cfg-label">Preu estimat (€) ${m.autoEstimatedPrice !== null ? `(Auto: ${core.formatMoney(m.autoEstimatedPrice)})` : ''}:</label>
                    <input type="text" inputmode="decimal" id="slItemEstPrice" value="${core.escapeHtml(estVal)}" placeholder="${m.autoEstimatedPrice !== null ? core.formatMoney(m.autoEstimatedPrice) : 'Opcional'}">
                </div>
            </div>

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">🤝 Delegat a algun convidat? (Opcional):</label>
                    <select id="slItemDelegGuest" onchange="app.views.santallucia.onModalFieldChange()">
                        ${santaLluciaView.buildGuestSelectOptions(delegSelectVal, '🏠 Cap delegació (ho fem nosaltres)')}
                    </select>
                </div>
                <div id="slItemDelegExtWrap" class="${delegSelectVal === '__EXTERNAL__' ? '' : 'hidden'}">
                    <label class="cfg-label">Nom persona externa:</label>
                    <input type="text" id="slItemDelegName" value="${core.escapeHtml(it.delegatedPersonName || '')}" placeholder="Ex: Nom de qui ho porta...">
                </div>
            </div>

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">📌 Notes d'encàrrec / recordatori:</label>
                    <textarea id="slItemOrderNotes" rows="2" placeholder="Ex: Fer recordatori, recollir dissabte...">${core.escapeHtml(it.orderPickupNotes || '')}</textarea>
                </div>
                <div>
                    <label class="cfg-label">📝 Balanç post-dinar d'enguany:</label>
                    <textarea id="slItemBalanceNotes" rows="2" placeholder="Ex: N'ha sobrat 1, amb la meitat fem...">${core.escapeHtml(it.postEventBalanceNotes || '')}</textarea>
                </div>
            </div>

            ${histBoxHtml}
        `, Boolean(existing));
    },

    toggleQuickStoreBox: () => {
        const box = document.getElementById('slQuickStoreBox');
        if (!box) return;
        box.classList.toggle('hidden');
        if (!box.classList.contains('hidden')) {
            document.getElementById('slQuickStoreName')?.focus();
        }
    },

    quickAddStoreFromItemModal: () => {
        const nameEl = document.getElementById('slQuickStoreName');
        const procEl = document.getElementById('slQuickStoreProc');
        const name = (nameEl?.value || '').trim();
        if (!name) return alert("Escriu el nom del nou comerç.");

        const sl = santaLluciaView.getData();
        const newStore = {
            id: santaLluciaView.uid('st'),
            name,
            procurementType: procEl?.value || 'IN_STORE',
            defaultOrderNotes: '',
            editionOrderNotes: '',
            updatedAt: Date.now()
        };
        sl.stores.push(newStore);
        core.saveLocal();

        const sel = document.getElementById('slItemStore');
        if (sel) {
            sel.innerHTML = sl.stores.map(s => `<option value="${core.escapeHtml(s.id)}">${core.escapeHtml(s.name)}</option>`).join('');
            sel.value = newStore.id;
        }
        if (nameEl) nameEl.value = '';
        document.getElementById('slQuickStoreBox')?.classList.add('hidden');
    },

    applyModalSuggestedQty: (formattedVal) => {
        const numInput = document.getElementById('slItemQtyNum');
        const dispInput = document.getElementById('slItemQtyDisplay');
        const ovInput = document.getElementById('slItemOverridden');
        if (numInput) numInput.value = formattedVal;
        if (dispInput) dispInput.value = '';
        if (ovInput) ovInput.value = '0';
    },

    /* --- 7.5. Modal Element de Logística i Préstec --- */
    openLogisticsModal: (logId = null) => {
        const sl = santaLluciaView.getData();
        const counters = santaLluciaView.computeGuestCounters(sl);
        const existing = logId ? sl.logistics.find(x => x.id === logId) : null;
        santaLluciaView.modalCtx = { type: 'logistics', id: existing?.id || null };

        const lg = existing || {
            name: '',
            calcRule: 'PER_DINER',
            ratioDivisor: 6,
            extraBuffer: 0,
            neededQtyManual: null,
            ownedQty: 0,
            ownedDetails: '',
            isOwnedVerified: true,
            notes: '',
            loans: []
        };
        const m = santaLluciaView.computeLogisticsMetrics(lg, sl, counters);
        const manStr = lg.neededQtyManual !== null && lg.neededQtyManual !== undefined && lg.neededQtyManual !== ''
            ? String(lg.neededQtyManual)
            : '';

        santaLluciaView.showModal(existing ? '🪑 Editar Parament / Logística' : '🪑 Nou Element de Logística', `
            <label class="cfg-label" style="margin-top:0;">Element (taules, cadires, coberts, copes...):</label>
            <input type="text" id="slLogName" value="${core.escapeHtml(lg.name)}" placeholder="Ex: Cadires, Plats fondos, Copes...">

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">Regla de càlcul automàtic:</label>
                    <select id="slLogRule" onchange="app.views.santallucia.onModalFieldChange()">
                        ${Object.entries(LOGISTICS_RULE_META).map(([k, lbl]) => `<option value="${k}" ${lg.calcRule === k ? 'selected' : ''}>${core.escapeHtml(lbl)}</option>`).join('')}
                    </select>
                </div>
                <div id="slLogRatioWrap" class="${lg.calcRule === 'RATIO_PER_DINERS' ? '' : 'hidden'}">
                    <label class="cfg-label">Comensals per unitat (divisor):</label>
                    <input type="number" id="slLogDivisor" min="1" value="${core.escapeHtml(lg.ratioDivisor || 6)}">
                </div>
            </div>

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">Marge extra automàtic (+):</label>
                    <input type="number" id="slLogBuffer" min="0" value="${core.escapeHtml(lg.extraBuffer || 0)}">
                </div>
                <div>
                    <label class="cfg-label">Quantitat necessària manual ${m.neededAuto !== null ? `(Auto: ${m.neededAuto})` : ''}:</label>
                    <input type="number" id="slLogManual" min="0" value="${core.escapeHtml(manStr)}" placeholder="${m.neededAuto !== null ? `Auto (${m.neededAuto})` : 'Ex: 2'}">
                </div>
            </div>

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">🏠 Quantitat disponible a casa:</label>
                    <input type="number" id="slLogOwned" min="0" value="${core.escapeHtml(lg.ownedQty || 0)}">
                </div>
                <div>
                    <label class="cfg-label">Detall de l'inventari propi:</label>
                    <input type="text" id="slLogDetails" value="${core.escapeHtml(lg.ownedDetails || '')}" placeholder="Ex: 12 menjador + 6 plegables...">
                </div>
            </div>

            <label class="toggle-tracking" style="margin-top:14px;">
                <input type="checkbox" id="slLogVerified" ${lg.isOwnedVerified ? 'checked' : ''}>
                <span>✅ <b>Inventari de casa verificat / comptat</b></span>
            </label>

            <label class="cfg-label">Notes (Opcional):</label>
            <textarea id="slLogNotes" rows="2" placeholder="Anotacions sobre préstecs habituals o muntatge...">${core.escapeHtml(lg.notes || '')}</textarea>
        `, Boolean(existing));
    },

    openLoanModal: (logId, loanId = null) => {
        const sl = santaLluciaView.getData();
        const lg = sl.logistics.find(x => x.id === logId);
        if (!lg) return;
        const existing = loanId ? (lg.loans || []).find(x => x.id === loanId) : null;
        santaLluciaView.modalCtx = { type: 'loan', parentId: logId, id: existing?.id || null };

        const ln = existing || {
            sourceType: 'BORROWED',
            providerGuestId: null,
            providerPerson: '',
            qty: 1,
            loanStatus: 'TO_REQUEST',
            pickupNotes: '',
            purchaseCost: null
        };

        const selGuestVal = ln.providerGuestId ? ln.providerGuestId : '__EXTERNAL__';
        const costStr = ln.purchaseCost !== null && ln.purchaseCost !== undefined && ln.purchaseCost !== ''
            ? String(ln.purchaseCost).replace('.', ',')
            : '';

        santaLluciaView.showModal(
            existing ? `✏️ Préstec / Compra — ${lg.name}` : `➕ Préstec o Compra — ${lg.name}`,
            `
            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label" style="margin-top:0;">Tipus d'origen:</label>
                    <select id="slLoanType" onchange="app.views.santallucia.onModalFieldChange()">
                        <option value="BORROWED" ${ln.sourceType === 'BORROWED' ? 'selected' : ''}>🤝 Demanat prestat / Delegat</option>
                        <option value="BUY" ${ln.sourceType === 'BUY' ? 'selected' : ''}>🛒 Compra puntual (suma a despesa)</option>
                    </select>
                </div>
                <div>
                    <label class="cfg-label" style="margin-top:0;">Quantitat d'unitats:</label>
                    <input type="number" id="slLoanQty" min="1" value="${core.escapeHtml(ln.qty || 1)}">
                </div>
            </div>

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">Convidat vinculat (si és del dinar):</label>
                    <select id="slLoanGuest" onchange="app.views.santallucia.onModalFieldChange()">
                        ${santaLluciaView.buildGuestSelectOptions(selGuestVal, '— Tria convidat o persona externa —')}
                    </select>
                </div>
                <div id="slLoanExtWrap" class="${!ln.providerGuestId ? '' : 'hidden'}">
                    <label class="cfg-label">Nom de qui ho deixa o comerç:</label>
                    <input type="text" id="slLoanProvider" value="${core.escapeHtml(ln.providerPerson || '')}" placeholder="Ex: Familiar, veí o botiga...">
                </div>
            </div>

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">Estat:</label>
                    <select id="slLoanStatus">
                        ${Object.entries(LOAN_STATUS_META).map(([k, v]) => `<option value="${k}" ${ln.loanStatus === k ? 'selected' : ''}>${v.icon} ${v.label}</option>`).join('')}
                    </select>
                </div>
                <div id="slLoanCostWrap" class="${ln.sourceType === 'BUY' ? '' : 'hidden'}">
                    <label class="cfg-label">Cost de compra (€):</label>
                    <input type="text" inputmode="decimal" id="slLoanCost" value="${core.escapeHtml(costStr)}" placeholder="0,00 €">
                </div>
            </div>

            <label class="cfg-label">Notes de recollida / retorn (Opcional):</label>
            <textarea id="slLoanNotes" rows="2" placeholder="Ex: Recollir divendres a la tarda...">${core.escapeHtml(ln.pickupNotes || '')}</textarea>
            `,
            Boolean(existing)
        );
    },

    /* --- 7.6. Modal Tiquet Global / Despesa --- */
    openReceiptModal: (receiptId = null, presetStoreId = null) => {
        const sl = santaLluciaView.getData();
        const existing = receiptId ? sl.receipts.find(x => x.id === receiptId) : null;
        santaLluciaView.modalCtx = { type: 'receipt', id: existing?.id || null };

        const r = existing || {
            storeId: presetStoreId || '',
            category: '',
            concept: presetStoreId ? (sl.stores.find(s => s.id === presetStoreId)?.name ? `${sl.stores.find(s => s.id === presetStoreId).name} - Tiquet` : '') : '',
            amount: null,
            expenseDate: core.getTodayIsoDate()
        };

        const amtStr = r.amount !== null && r.amount !== undefined && r.amount !== ''
            ? String(r.amount).replace('.', ',')
            : '';

        const storeOpts = `<option value="">— Cap botiga (Despesa directa general) —</option>` +
            (sl.stores || []).map(s => `<option value="${core.escapeHtml(s.id)}" ${r.storeId === s.id ? 'selected' : ''}>🏪 ${core.escapeHtml(s.name)}</option>`).join('');

        santaLluciaView.showModal(existing ? '🧾 Editar Tiquet / Despesa' : '🧾 Nou Tiquet Global o Despesa', `
            <label class="cfg-label" style="margin-top:0;">Concepte del tiquet o despesa:</label>
            <input type="text" id="slRecConcept" value="${core.escapeHtml(r.concept || '')}" placeholder="Ex: Tiquet carnisseria, Tiquet supermercat 1, Gel...">

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">Botiga associada (Tiquet global):</label>
                    <select id="slRecStore">${storeOpts}</select>
                </div>
                <div>
                    <label class="cfg-label">Import real (€):</label>
                    <input type="text" inputmode="decimal" id="slRecAmount" value="${core.escapeHtml(amtStr)}" placeholder="Ex: 127,30">
                </div>
            </div>

            <div class="modal-form-two-col">
                <div>
                    <label class="cfg-label">Categoria escandall (Opcional si és botiga):</label>
                    <select id="slRecCategory">
                        <option value="">✨ Automàtica segons botiga / ítems</option>
                        ${ITEM_CATEGORIES_ORDER.map(k => `<option value="${k}" ${r.category === k ? 'selected' : ''}>${ITEM_CATEGORY_META[k].icon} ${ITEM_CATEGORY_META[k].label}</option>`).join('')}
                    </select>
                </div>
                <div>
                    <label class="cfg-label">Data de compra (Opcional):</label>
                    <input type="date" id="slRecDate" value="${core.escapeHtml(r.expenseDate || '')}">
                </div>
            </div>
        `, Boolean(existing));
    },

    onModalFieldChange: () => {
        const ctx = santaLluciaView.modalCtx;
        if (!ctx) return;

        if (ctx.type === 'item') {
            const val = document.getElementById('slItemDelegGuest')?.value || '';
            document.getElementById('slItemDelegExtWrap')?.classList.toggle('hidden', val !== '__EXTERNAL__');
        } else if (ctx.type === 'logistics') {
            const rule = document.getElementById('slLogRule')?.value || '';
            document.getElementById('slLogRatioWrap')?.classList.toggle('hidden', rule !== 'RATIO_PER_DINERS');
        } else if (ctx.type === 'loan') {
            const type = document.getElementById('slLoanType')?.value || 'BORROWED';
            const gVal = document.getElementById('slLoanGuest')?.value || '';
            document.getElementById('slLoanCostWrap')?.classList.toggle('hidden', type !== 'BUY');
            document.getElementById('slLoanExtWrap')?.classList.toggle('hidden', Boolean(gVal && gVal !== '__EXTERNAL__'));
        }
    },

    /* --- 7.7. Desar, Eliminar i Tancament per Backdrop --- */
    saveModal: (silentIfEmpty = false) => {
        const ctx = santaLluciaView.modalCtx;
        if (!ctx) return;
        const sl = santaLluciaView.getData();
        const now = Date.now();

        if (ctx.type === 'edition') {
            const y = parseInt(document.getElementById('slEdYear')?.value, 10) || core.getChristmasYear();
            sl.edition.year = y;
            sl.edition.eventDate = document.getElementById('slEdDate')?.value || '';
            sl.edition.defaultReferenceYear = parseInt(document.getElementById('slEdRefYear')?.value, 10) || 2024;
            sl.edition.generalNotes = (document.getElementById('slEdNotes')?.value || '').trim();
            sl.edition.updatedAt = now;
        } else if (ctx.type === 'guest') {
            const name = (document.getElementById('slGuestName')?.value || '').trim();
            if (!name) {
                if (silentIfEmpty) { core.closeModal('slModal'); return; }
                return alert("Escriu el nom de l'assistent.");
            }
            const existing = ctx.id ? sl.guests.find(x => x.id === ctx.id) : null;
            const obj = Object.assign({
                id: ctx.id || santaLluciaView.uid('g'),
                isExemptFromSplit: false,
                paymentStatus: 'N_A',
                paidAmount: null,
                sortOrder: sl.guests.length
            }, existing || {}, {
                name,
                profileType: document.getElementById('slGuestProfile').value,
                attendanceStatus: document.getElementById('slGuestStatus').value,
                isHost: document.getElementById('slGuestIsHost').checked,
                notes: (document.getElementById('slGuestNotes').value || '').trim(),
                updatedAt: now
            });
            if (existing) Object.assign(existing, obj);
            else sl.guests.push(obj);
        } else if (ctx.type === 'store') {
            const name = (document.getElementById('slStoreName')?.value || '').trim();
            if (!name) {
                if (silentIfEmpty) { core.closeModal('slModal'); return; }
                return alert("Escriu el nom del comerç.");
            }
            const existing = ctx.id ? sl.stores.find(x => x.id === ctx.id) : null;
            const obj = Object.assign({ id: ctx.id || santaLluciaView.uid('st') }, existing || {}, {
                name,
                procurementType: document.getElementById('slStoreProc').value,
                editionOrderNotes: (document.getElementById('slStoreEditionNotes').value || '').trim(),
                defaultOrderNotes: (document.getElementById('slStoreDefaultNotes').value || '').trim(),
                updatedAt: now
            });
            if (existing) Object.assign(existing, obj);
            else sl.stores.push(obj);
        } else if (ctx.type === 'item') {
            const name = (document.getElementById('slItemName')?.value || '').trim();
            if (!name) {
                if (silentIfEmpty) { core.closeModal('slModal'); return; }
                return alert("Escriu el nom del producte o ingredient.");
            }
            const existing = ctx.id ? sl.items.find(x => x.id === ctx.id) : null;
            const delegSel = document.getElementById('slItemDelegGuest')?.value || '';
            const delegGuestId = (delegSel && delegSel !== '__EXTERNAL__') ? delegSel : null;
            const delegPersonName = delegSel === '__EXTERNAL__'
                ? (document.getElementById('slItemDelegName')?.value || '').trim()
                : '';

            const qtyNum = santaLluciaView.parseNum(document.getElementById('slItemQtyNum')?.value);
            const qtyDisp = (document.getElementById('slItemQtyDisplay')?.value || '').trim();
            const isOverridden = document.getElementById('slItemOverridden')?.value === '1';

            const actPrice = santaLluciaView.parseNum(document.getElementById('slItemActPrice')?.value);
            const estPrice = santaLluciaView.parseNum(document.getElementById('slItemEstPrice')?.value);

            const obj = Object.assign({
                id: ctx.id || santaLluciaView.uid('it'),
                history: []
            }, existing || {}, {
                name,
                storeId: document.getElementById('slItemStore')?.value || '',
                category: document.getElementById('slItemCategory').value,
                status: document.getElementById('slItemStatus').value,
                scalingRule: document.getElementById('slItemRule').value,
                plannedQtyNumeric: isOverridden ? qtyNum : (existing?.plannedQtyNumeric ?? qtyNum),
                plannedQtyUnit: (document.getElementById('slItemQtyUnit')?.value || '').trim(),
                plannedQtyDisplay: qtyDisp,
                isQtyManuallyOverridden: isOverridden,
                actualPrice: actPrice !== null ? Number(actPrice.toFixed(2)) : null,
                estimatedPrice: estPrice !== null ? Number(estPrice.toFixed(2)) : null,
                delegatedGuestId: delegGuestId,
                delegatedPersonName: delegPersonName,
                orderPickupNotes: (document.getElementById('slItemOrderNotes')?.value || '').trim(),
                postEventBalanceNotes: (document.getElementById('slItemBalanceNotes')?.value || '').trim(),
                updatedAt: now
            });
            if (existing) Object.assign(existing, obj);
            else sl.items.push(obj);
        } else if (ctx.type === 'logistics') {
            const name = (document.getElementById('slLogName')?.value || '').trim();
            if (!name) {
                if (silentIfEmpty) { core.closeModal('slModal'); return; }
                return alert("Escriu el nom de l'element de parament.");
            }
            const existing = ctx.id ? sl.logistics.find(x => x.id === ctx.id) : null;
            const manParsed = santaLluciaView.parseNum(document.getElementById('slLogManual')?.value);

            const obj = Object.assign({
                id: ctx.id || santaLluciaView.uid('lg'),
                loans: []
            }, existing || {}, {
                name,
                calcRule: document.getElementById('slLogRule').value,
                ratioDivisor: Math.max(1, parseInt(document.getElementById('slLogDivisor')?.value, 10) || 6),
                extraBuffer: Math.max(0, parseInt(document.getElementById('slLogBuffer')?.value, 10) || 0),
                neededQtyManual: manParsed !== null ? Math.max(0, Math.round(manParsed)) : null,
                ownedQty: Math.max(0, parseInt(document.getElementById('slLogOwned')?.value, 10) || 0),
                ownedDetails: (document.getElementById('slLogDetails')?.value || '').trim(),
                isOwnedVerified: document.getElementById('slLogVerified').checked,
                notes: (document.getElementById('slLogNotes')?.value || '').trim(),
                updatedAt: now
            });
            if (existing) Object.assign(existing, obj);
            else sl.logistics.push(obj);
        } else if (ctx.type === 'loan') {
            const lg = sl.logistics.find(x => x.id === ctx.parentId);
            if (!lg) return;
            const gSel = document.getElementById('slLoanGuest')?.value || '';
            const guestObj = (gSel && gSel !== '__EXTERNAL__') ? sl.guests.find(g => g.id === gSel) : null;
            const provText = guestObj
                ? guestObj.name
                : (document.getElementById('slLoanProvider')?.value || '').trim();

            if (!provText) {
                if (silentIfEmpty) { core.closeModal('slModal'); return; }
                return alert("Indica qui deixa el material o a quin comerç es compra.");
            }

            const sType = document.getElementById('slLoanType').value;
            const costParsed = santaLluciaView.parseNum(document.getElementById('slLoanCost')?.value);
            if (!lg.loans) lg.loans = [];
            const existing = ctx.id ? lg.loans.find(x => x.id === ctx.id) : null;

            const loanObj = {
                id: ctx.id || santaLluciaView.uid('ln'),
                sourceType: sType,
                providerGuestId: guestObj ? guestObj.id : null,
                providerPerson: provText,
                qty: Math.max(1, parseInt(document.getElementById('slLoanQty')?.value, 10) || 1),
                loanStatus: document.getElementById('slLoanStatus').value,
                pickupNotes: (document.getElementById('slLoanNotes')?.value || '').trim(),
                purchaseCost: (sType === 'BUY' && costParsed !== null) ? Number(costParsed.toFixed(2)) : null
            };
            if (existing) Object.assign(existing, loanObj);
            else lg.loans.push(loanObj);
            lg.updatedAt = now;
        } else if (ctx.type === 'receipt') {
            const concept = (document.getElementById('slRecConcept')?.value || '').trim();
            const amt = santaLluciaView.parseNum(document.getElementById('slRecAmount')?.value);
            if (!concept && amt === null) {
                if (silentIfEmpty) { core.closeModal('slModal'); return; }
                return alert("Escriu el concepte i l'import del tiquet.");
            }
            if (amt === null || amt < 0) {
                if (silentIfEmpty) { core.closeModal('slModal'); return; }
                return alert("Introdueix un import vàlid en euros.");
            }
            const storeId = document.getElementById('slRecStore')?.value || null;
            const storeName = storeId ? sl.stores.find(s => s.id === storeId)?.name : '';
            const existing = ctx.id ? sl.receipts.find(x => x.id === ctx.id) : null;

            const obj = Object.assign({ id: ctx.id || santaLluciaView.uid('rc') }, existing || {}, {
                concept: concept || (storeName ? `${storeName} - Tiquet` : 'Despesa Santa Llúcia'),
                storeId: storeId || null,
                category: document.getElementById('slRecCategory')?.value || null,
                amount: Number(amt.toFixed(2)),
                expenseDate: document.getElementById('slRecDate')?.value || '',
                updatedAt: now
            });
            if (existing) Object.assign(existing, obj);
            else sl.receipts.push(obj);
        }

        core.saveLocal();
        core.closeModal('slModal');
        core.renderAll();
    },

    deleteModalEntity: () => {
        const ctx = santaLluciaView.modalCtx;
        if (!ctx || !ctx.id) return;
        const sl = santaLluciaView.getData();

        if (!confirm("Segur que vols eliminar aquest element?")) return;

        if (ctx.type === 'guest') {
            sl.guests = sl.guests.filter(x => x.id !== ctx.id);
            sl.items.forEach(it => { if (it.delegatedGuestId === ctx.id) it.delegatedGuestId = null; });
            santaLluciaView.markDeleted(ctx.id);
        } else if (ctx.type === 'store') {
            sl.stores = sl.stores.filter(x => x.id !== ctx.id);
            santaLluciaView.markDeleted(ctx.id);
        } else if (ctx.type === 'item') {
            sl.items = sl.items.filter(x => x.id !== ctx.id);
            santaLluciaView.markDeleted(ctx.id);
        } else if (ctx.type === 'logistics') {
            sl.logistics = sl.logistics.filter(x => x.id !== ctx.id);
            santaLluciaView.markDeleted(ctx.id);
        } else if (ctx.type === 'loan') {
            const lg = sl.logistics.find(x => x.id === ctx.parentId);
            if (lg && Array.isArray(lg.loans)) {
                lg.loans = lg.loans.filter(x => x.id !== ctx.id);
                lg.updatedAt = Date.now();
                santaLluciaView.markDeleted(ctx.id);
            }
        } else if (ctx.type === 'receipt') {
            sl.receipts = sl.receipts.filter(x => x.id !== ctx.id);
            santaLluciaView.markDeleted(ctx.id);
        }

        core.saveLocal();
        core.closeModal('slModal');
        core.renderAll();
    },

    handleBackdrop: () => {
        santaLluciaView.saveModal(true);
    }
};
