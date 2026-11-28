/**
 * Taskflow Expense Tracker — premium dark financial dashboard
 * Factory: window.TaskflowExpenseDashboard(api)
 */
(function (global) {
  'use strict';

  var PAYMENT_METHODS = [
    { id: 'cash', label: 'Cash' },
    { id: 'upi', label: 'UPI' },
    { id: 'credit_card', label: 'Credit card' },
    { id: 'debit_card', label: 'Debit card' },
    { id: 'bank_transfer', label: 'Bank transfer' },
    { id: 'other', label: 'Other' }
  ];

  var EXPENSE_CATEGORIES = ['Food', 'Transport', 'Bills', 'Shopping', 'Health', 'Education', 'Other'];
  var INCOME_CATEGORIES = ['Salary', 'Freelance', 'Gift', 'Refund', 'Other'];
  var ALL_CATEGORIES = EXPENSE_CATEGORIES.concat(INCOME_CATEGORIES.filter(function (c) {
    return EXPENSE_CATEGORIES.indexOf(c) === -1;
  }));

  var CATEGORY_META = {
    Food: { icon: 'utensils', color: '#F59E0B' },
    Transport: { icon: 'bus', color: '#22D3EE' },
    Bills: { icon: 'receipt', color: '#818CF8' },
    Shopping: { icon: 'shopping-bag', color: '#F472B6' },
    Health: { icon: 'heart-pulse', color: '#34D399' },
    Education: { icon: 'graduation-cap', color: '#A78BFA' },
    Other: { icon: 'circle-ellipsis', color: '#71717A' },
    Salary: { icon: 'banknote', color: '#34D399' },
    Freelance: { icon: 'briefcase', color: '#60A5FA' },
    Gift: { icon: 'gift', color: '#FBBF24' },
    Refund: { icon: 'rotate-ccw', color: '#2DD4BF' }
  };

  var FREQUENCIES = [
    { id: 'daily', label: 'Daily' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'monthly', label: 'Monthly' },
    { id: 'yearly', label: 'Yearly' }
  ];

  var TX_PAGE_SIZE = 10;
  var chartInstances = {};

  function pad2(n) { return String(n).padStart(2, '0'); }

  function formatLocalDate(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseDate(str) {
    if (!str || typeof str !== 'string') return null;
    var p = str.split('-');
    if (p.length !== 3) return null;
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12, 0, 0, 0);
    return isNaN(d.getTime()) ? null : d;
  }

  function monthKey(dateStr) {
    return (dateStr || '').slice(0, 7);
  }

  function addMonths(ym, n) {
    var p = ym.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1 + n, 1);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }

  function daysInMonth(ym) {
    var p = ym.split('-');
    return new Date(Number(p[0]), Number(p[1]), 0).getDate();
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function paymentLabel(id) {
    var m = PAYMENT_METHODS.find(function (x) { return x.id === id; });
    return m ? m.label : 'Other';
  }

  function normalizePayment(pm) {
    var ok = PAYMENT_METHODS.some(function (x) { return x.id === pm; });
    return ok ? pm : 'other';
  }

  function categoriesForType(type) {
    return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  }

  function migrateExpenseState(state, helpers) {
    var today = helpers.todayStr();
    if (!Array.isArray(state.expenses)) state.expenses = [];
    state.expenses = state.expenses.map(function (ex) {
      if (!ex || typeof ex !== 'object') return null;
      var type = ex.type === 'income' ? 'income' : 'expense';
      var cats = categoriesForType(type);
      var category = cats.indexOf(ex.category) !== -1
        ? ex.category
        : (ALL_CATEGORIES.indexOf(ex.category) !== -1 ? ex.category : 'Other');
      var tags = Array.isArray(ex.tags)
        ? ex.tags.map(function (t) { return String(t).trim(); }).filter(Boolean)
        : (typeof ex.tags === 'string' && ex.tags
          ? ex.tags.split(',').map(function (t) { return t.trim(); }).filter(Boolean)
          : []);
      return {
        id: ex.id || uid('e'),
        title: String(ex.title || ex.description || 'Untitled').trim() || 'Untitled',
        amount: Math.round((Number(ex.amount) || 0) * 100) / 100,
        category: category,
        date: typeof ex.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ex.date) ? ex.date : today,
        type: type,
        paymentMethod: normalizePayment(ex.paymentMethod),
        notes: typeof ex.notes === 'string' ? ex.notes : '',
        tags: tags,
        createdAt: Number(ex.createdAt) || Date.now(),
        updatedAt: Number(ex.updatedAt) || Number(ex.createdAt) || Date.now(),
        recurringId: ex.recurringId || null,
        occurrenceKey: ex.occurrenceKey || null
      };
    }).filter(Boolean);

    if (!Array.isArray(state.budgets)) state.budgets = [];
    state.budgets = state.budgets.filter(function (b) { return b && typeof b === 'object'; }).map(function (b) {
      return {
        id: b.id || uid('b'),
        category: ALL_CATEGORIES.indexOf(b.category) !== -1 ? b.category : 'Other',
        limit: Math.max(0, Math.round((Number(b.limit) || 0) * 100) / 100),
        createdAt: Number(b.createdAt) || Date.now()
      };
    });

    if (!Array.isArray(state.recurring)) state.recurring = [];
    state.recurring = state.recurring.filter(function (r) { return r && typeof r === 'object'; }).map(function (r) {
      var type = r.type === 'income' ? 'income' : 'expense';
      var cats = categoriesForType(type);
      return {
        id: r.id || uid('r'),
        title: String(r.title || '').trim() || 'Recurring',
        amount: Math.round((Number(r.amount) || 0) * 100) / 100,
        category: cats.indexOf(r.category) !== -1 ? r.category : 'Other',
        type: type,
        paymentMethod: normalizePayment(r.paymentMethod),
        frequency: ['daily', 'weekly', 'monthly', 'yearly'].indexOf(r.frequency) !== -1 ? r.frequency : 'monthly',
        startDate: r.startDate || today,
        endDate: r.endDate || '',
        notes: typeof r.notes === 'string' ? r.notes : '',
        lastGenerated: r.lastGenerated || null,
        generatedKeys: Array.isArray(r.generatedKeys) ? r.generatedKeys : [],
        createdAt: Number(r.createdAt) || Date.now()
      };
    });

    if (typeof state.monthlyBudget !== 'number' || !isFinite(state.monthlyBudget)) {
      state.monthlyBudget = 0;
    } else {
      state.monthlyBudget = Math.max(0, Math.round(state.monthlyBudget * 100) / 100);
    }

    var ui = state.expenseUi && typeof state.expenseUi === 'object' ? state.expenseUi : {};
    state.expenseUi = {
      tab: ['overview', 'transactions', 'analytics', 'budgets', 'calendar', 'reports'].indexOf(ui.tab) !== -1 ? ui.tab : 'overview',
      txPage: Math.max(1, Number(ui.txPage) || 1),
      txSort: ui.txSort === 'amount_asc' || ui.txSort === 'amount_desc' || ui.txSort === 'date_asc' ? ui.txSort : 'date_desc',
      txType: ui.txType === 'income' || ui.txType === 'expense' ? ui.txType : 'all',
      txCategory: typeof ui.txCategory === 'string' ? ui.txCategory : 'all',
      txPayment: typeof ui.txPayment === 'string' ? ui.txPayment : 'all',
      txFrom: typeof ui.txFrom === 'string' ? ui.txFrom : '',
      txTo: typeof ui.txTo === 'string' ? ui.txTo : '',
      txQuery: typeof ui.txQuery === 'string' ? ui.txQuery : '',
      calendarMonth: /^\d{4}-\d{2}$/.test(ui.calendarMonth || '') ? ui.calendarMonth : today.slice(0, 7),
      selectedDay: typeof ui.selectedDay === 'string' ? ui.selectedDay : '',
      analyticsRange: ui.analyticsRange === '12m' || ui.analyticsRange === 'custom' ? ui.analyticsRange : '6m',
      analyticsFrom: typeof ui.analyticsFrom === 'string' ? ui.analyticsFrom : '',
      analyticsTo: typeof ui.analyticsTo === 'string' ? ui.analyticsTo : '',
      analyticsMonth: /^\d{4}-\d{2}$/.test(ui.analyticsMonth || '') ? ui.analyticsMonth : today.slice(0, 7),
      reportType: typeof ui.reportType === 'string' ? ui.reportType : 'monthly',
      editingTxId: null,
      editingBudgetId: null,
      editingRecurringId: null
    };

    return state;
  }

  function advanceDate(dateStr, frequency) {
    var d = parseDate(dateStr);
    if (!d) return null;
    if (frequency === 'daily') d.setDate(d.getDate() + 1);
    else if (frequency === 'weekly') d.setDate(d.getDate() + 7);
    else if (frequency === 'yearly') d.setFullYear(d.getFullYear() + 1);
    else d.setMonth(d.getMonth() + 1);
    return formatLocalDate(d);
  }

  function generateRecurring(state, helpers) {
    var today = helpers.todayStr();
    var changed = false;
    if (!Array.isArray(state.recurring)) return false;
    if (!Array.isArray(state.expenses)) state.expenses = [];

    state.recurring.forEach(function (rule) {
      if (!rule || !rule.startDate || !(rule.amount > 0)) return;
      var keys = Array.isArray(rule.generatedKeys) ? rule.generatedKeys.slice() : [];
      var cursor = rule.startDate;
      var guard = 0;
      while (cursor && cursor <= today && guard < 800) {
        guard++;
        if (rule.endDate && cursor > rule.endDate) break;
        var key = rule.id + ':' + cursor;
        var exists = keys.indexOf(key) !== -1
          || state.expenses.some(function (ex) { return ex.occurrenceKey === key; });
        if (!exists) {
          state.expenses.push({
            id: uid('e'),
            title: rule.title,
            amount: rule.amount,
            category: rule.category,
            date: cursor,
            type: rule.type,
            paymentMethod: rule.paymentMethod,
            notes: rule.notes || '',
            tags: ['recurring'],
            createdAt: Date.now(),
            updatedAt: Date.now(),
            recurringId: rule.id,
            occurrenceKey: key
          });
          keys.push(key);
          changed = true;
        }
        if (keys.indexOf(key) === -1) keys.push(key);
        rule.lastGenerated = cursor;
        cursor = advanceDate(cursor, rule.frequency);
        if (!cursor || cursor === rule.lastGenerated) break;
      }
      rule.generatedKeys = keys;
    });
    return changed;
  }

  function destroyCharts() {
    Object.keys(chartInstances).forEach(function (k) {
      try { chartInstances[k].destroy(); } catch (e) {}
      delete chartInstances[k];
    });
  }

  function upsertChart(key, canvas, config) {
    if (!global.Chart || !canvas) return null;
    if (chartInstances[key]) {
      try { chartInstances[key].destroy(); } catch (e) {}
      delete chartInstances[key];
    }
    chartInstances[key] = new global.Chart(canvas.getContext('2d'), config);
    return chartInstances[key];
  }

  function TaskflowExpenseDashboard(api) {
    var root = null;
    var bound = false;

    function state() { return api.getState(); }
    function save() { api.saveState(); }
    function toast(msg, undo) { api.showToast(msg, undo); }
    function money(n) { return api.formatMoney(n); }
    function esc(s) { return api.escapeHtml(s); }
    function today() { return api.todayStr(); }
    function refreshIcons() {
      if (global.lucide && typeof global.lucide.createIcons === 'function') {
        global.lucide.createIcons();
      }
    }

    function ui() {
      var s = state();
      if (!s.expenseUi) migrateExpenseState(s, api);
      return s.expenseUi;
    }

    function ensureMigrated() {
      var s = state();
      migrateExpenseState(s, api);
      if (generateRecurring(s, api)) save();
    }

    function monthBounds(ym) {
      var start = ym + '-01';
      var end = ym + '-' + pad2(daysInMonth(ym));
      return { start: start, end: end };
    }

    function inRange(date, from, to) {
      if (from && date < from) return false;
      if (to && date > to) return false;
      return true;
    }

    function txs() {
      return state().expenses || [];
    }

    function filterByMonth(list, ym) {
      return list.filter(function (ex) { return monthKey(ex.date) === ym; });
    }

    function sumByType(list, type) {
      return list.reduce(function (acc, ex) {
        if (ex.type === type) return acc + (Number(ex.amount) || 0);
        return acc;
      }, 0);
    }

    function expenseSum(list) { return sumByType(list, 'expense'); }
    function incomeSum(list) { return sumByType(list, 'income'); }

    function prevMonthCompare(ym) {
      var prev = addMonths(ym, -1);
      var cur = filterByMonth(txs(), ym);
      var prv = filterByMonth(txs(), prev);
      return {
        incomeDelta: incomeSum(cur) - incomeSum(prv),
        expenseDelta: expenseSum(cur) - expenseSum(prv)
      };
    }

    function deltaHtml(delta) {
      if (!delta) return '<span class="ex-muted">vs last month —</span>';
      var up = delta > 0;
      var cls = up ? 'ex-warn' : 'ex-income';
      var sign = up ? '+' : '';
      return '<span class="' + cls + '">' + sign + money(delta) + ' vs last mo</span>';
    }

    function setTab(tab) {
      ui().tab = tab;
      save();
      render();
    }

    function openTxModal(txId, preset) {
      var modal = document.getElementById('ex-tx-modal');
      if (!modal) return;
      var editing = txId ? txs().find(function (t) { return t.id === txId; }) : null;
      ui().editingTxId = editing ? editing.id : null;
      document.getElementById('ex-tx-modal-title').textContent = editing ? 'Edit transaction' : 'Add transaction';
      document.getElementById('ex-tx-title').value = editing ? editing.title : '';
      document.getElementById('ex-tx-amount').value = editing ? editing.amount : '';
      document.getElementById('ex-tx-type').value = editing ? editing.type : (preset && preset.type) || 'expense';
      document.getElementById('ex-tx-payment').value = editing ? editing.paymentMethod : 'upi';
      document.getElementById('ex-tx-date').value = editing ? editing.date : (preset && preset.date) || today();
      document.getElementById('ex-tx-notes').value = editing ? (editing.notes || '') : '';
      document.getElementById('ex-tx-tags').value = editing && editing.tags ? editing.tags.join(', ') : '';
      fillCategorySelect(document.getElementById('ex-tx-category'), document.getElementById('ex-tx-type').value, editing ? editing.category : null);
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      setTimeout(function () { document.getElementById('ex-tx-title').focus(); }, 30);
      refreshIcons();
    }

    function closeTxModal() {
      var modal = document.getElementById('ex-tx-modal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      ui().editingTxId = null;
    }

    function fillCategorySelect(sel, type, selected) {
      if (!sel) return;
      var cats = categoriesForType(type);
      sel.innerHTML = cats.map(function (c) {
        return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
      }).join('');
      if (selected && cats.indexOf(selected) !== -1) sel.value = selected;
      else sel.value = cats[0];
    }

    function saveTxFromModal() {
      var title = document.getElementById('ex-tx-title').value.trim();
      var amount = Math.round(Number(document.getElementById('ex-tx-amount').value) * 100) / 100;
      var type = document.getElementById('ex-tx-type').value === 'income' ? 'income' : 'expense';
      var category = document.getElementById('ex-tx-category').value;
      var date = document.getElementById('ex-tx-date').value || today();
      var paymentMethod = normalizePayment(document.getElementById('ex-tx-payment').value);
      var notes = document.getElementById('ex-tx-notes').value.trim();
      var tags = document.getElementById('ex-tx-tags').value.split(',').map(function (t) { return t.trim(); }).filter(Boolean);
      if (!title || !isFinite(amount) || amount <= 0) {
        toast('Enter a description and a positive amount');
        return;
      }
      var cats = categoriesForType(type);
      if (cats.indexOf(category) === -1) category = 'Other';
      var s = state();
      if (!Array.isArray(s.expenses)) s.expenses = [];
      var id = ui().editingTxId;
      if (id) {
        var ex = s.expenses.find(function (t) { return t.id === id; });
        if (ex) {
          ex.title = title;
          ex.amount = amount;
          ex.type = type;
          ex.category = category;
          ex.date = date;
          ex.paymentMethod = paymentMethod;
          ex.notes = notes;
          ex.tags = tags;
          ex.updatedAt = Date.now();
        }
        toast('Transaction updated');
      } else {
        s.expenses.push({
          id: uid('e'),
          title: title,
          amount: amount,
          type: type,
          category: category,
          date: date,
          paymentMethod: paymentMethod,
          notes: notes,
          tags: tags,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          recurringId: null,
          occurrenceKey: null
        });
        toast(type === 'income' ? 'Income added' : 'Expense added');
      }
      closeTxModal();
      save();
      render();
      api.renderAll && api.renderAll();
    }

    function confirmDelete(message, onYes) {
      var modal = document.getElementById('ex-confirm-modal');
      if (!modal) {
        if (global.confirm(message)) onYes();
        return;
      }
      document.getElementById('ex-confirm-msg').textContent = message;
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      var yes = document.getElementById('ex-confirm-yes');
      var no = document.getElementById('ex-confirm-no');
      function cleanup() {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        yes.removeEventListener('click', onConfirm);
        no.removeEventListener('click', onCancel);
      }
      function onConfirm() { cleanup(); onYes(); }
      function onCancel() { cleanup(); }
      yes.addEventListener('click', onConfirm);
      no.addEventListener('click', onCancel);
    }

    function deleteTx(id) {
      confirmDelete('Delete this transaction? This cannot be undone from here (Undo toast still works).', function () {
        var s = state();
        api.setUndoSnapshot && api.setUndoSnapshot({ kind: 'expenses', data: JSON.parse(JSON.stringify(s.expenses)) });
        s.expenses = (s.expenses || []).filter(function (ex) { return ex.id !== id; });
        save();
        render();
        api.renderAll && api.renderAll();
        toast('Transaction deleted', true);
      });
    }

    function getFilteredTransactions() {
      var u = ui();
      var q = (u.txQuery || state().search || '').trim().toLowerCase();
      var list = txs().filter(function (ex) {
        if (u.txType !== 'all' && ex.type !== u.txType) return false;
        if (u.txCategory !== 'all' && ex.category !== u.txCategory) return false;
        if (u.txPayment !== 'all' && ex.paymentMethod !== u.txPayment) return false;
        if (!inRange(ex.date, u.txFrom, u.txTo)) return false;
        if (!q) return true;
        var hay = [ex.title, ex.category, ex.notes, ex.paymentMethod, (ex.tags || []).join(' '), String(ex.amount)].join(' ').toLowerCase();
        return hay.indexOf(q) !== -1;
      });
      list.sort(function (a, b) {
        if (u.txSort === 'amount_asc') return (a.amount || 0) - (b.amount || 0);
        if (u.txSort === 'amount_desc') return (b.amount || 0) - (a.amount || 0);
        if (u.txSort === 'date_asc') {
          if (a.date !== b.date) return (a.date || '').localeCompare(b.date || '');
          return (a.createdAt || 0) - (b.createdAt || 0);
        }
        if (a.date !== b.date) return (b.date || '').localeCompare(a.date || '');
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
      return list;
    }

    function analyticsDateRange() {
      var u = ui();
      var t = today();
      if (u.analyticsRange === 'custom' && u.analyticsFrom && u.analyticsTo) {
        return { from: u.analyticsFrom, to: u.analyticsTo };
      }
      var months = u.analyticsRange === '12m' ? 12 : 6;
      var end = parseDate(t);
      var start = new Date(end.getFullYear(), end.getMonth() - (months - 1), 1);
      return { from: formatLocalDate(start), to: t };
    }

    function monthSeries(from, to) {
      var keys = [];
      var cur = monthKey(from);
      var end = monthKey(to);
      var guard = 0;
      while (cur <= end && guard < 48) {
        keys.push(cur);
        cur = addMonths(cur, 1);
        guard++;
      }
      return keys;
    }

    function chartToken(name, fallback) {
      try {
        var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
        return v || fallback;
      } catch (e) {
        return fallback;
      }
    }

    function chartDefaults() {
      return {
        color: chartToken('--tf-muted', '#A1A1AA'),
        borderColor: chartToken('--tf-border', '#27272A'),
        font: { family: "'Segoe UI', system-ui, sans-serif", size: 11 }
      };
    }

    function applyChartDarkDefaults() {
      if (typeof Chart === 'undefined' || !Chart.defaults) return;
      Chart.defaults.color = chartToken('--tf-muted', '#A1A1AA');
      Chart.defaults.borderColor = chartToken('--tf-border-subtle', '#202024');
      Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";
      if (Chart.defaults.plugins && Chart.defaults.plugins.legend && Chart.defaults.plugins.legend.labels) {
        Chart.defaults.plugins.legend.labels.color = chartToken('--tf-muted', '#A1A1AA');
      }
      if (Chart.defaults.scale) {
        Chart.defaults.scale.grid = Chart.defaults.scale.grid || {};
        Chart.defaults.scale.grid.color = chartToken('--tf-border-subtle', '#202024');
        Chart.defaults.scale.ticks = Chart.defaults.scale.ticks || {};
        Chart.defaults.scale.ticks.color = chartToken('--tf-faint', '#71717A');
      }
    }
    applyChartDarkDefaults();

    function renderOverview(container) {
      var ym = today().slice(0, 7);
      var monthTx = filterByMonth(txs(), ym);
      var income = incomeSum(monthTx);
      var expenses = expenseSum(monthTx);
      var balance = income - expenses;
      var budget = Number(state().monthlyBudget) || 0;
      var savingsRate = income > 0 ? Math.round(((income - expenses) / income) * 1000) / 10 : 0;
      var todaySpend = expenseSum(txs().filter(function (ex) { return ex.date === today() && ex.type === 'expense'; }));
      var cmp = prevMonthCompare(ym);
      var remaining = budget > 0 ? budget - expenses : balance;

      container.innerHTML =
        '<div class="ex-grid-stats">' +
          card('Total Income', money(income), 'trending-up', 'ex-income', deltaHtml(cmp.incomeDelta)) +
          card('Total Expenses', money(expenses), 'trending-down', 'ex-expense', deltaHtml(cmp.expenseDelta)) +
          card('Remaining Balance', money(balance), 'wallet', balance >= 0 ? 'ex-income' : 'ex-expense', budget ? 'Budget left ' + money(Math.max(0, budget - expenses)) : 'Income − expenses') +
          card('Monthly Budget', budget ? money(budget) : 'Not set', 'piggy-bank', 'ex-accent', budget ? Math.min(100, Math.round((expenses / budget) * 100)) + '% used' : 'Set in Budgets') +
          card('Savings Rate', (income > 0 ? savingsRate + '%' : '—'), 'sparkles', savingsRate >= 0 ? 'ex-income' : 'ex-expense', 'This month') +
          card("Today's Spending", money(todaySpend), 'sun', 'ex-warn', today()) +
        '</div>' +
        '<div class="ex-grid-charts">' +
          '<div class="ex-card"><div class="ex-card-head"><h3>Monthly trend</h3><span class="ex-muted">Last 6 months</span></div><div class="ex-chart-wrap"><canvas id="ex-chart-trend"></canvas></div></div>' +
          '<div class="ex-card"><div class="ex-card-head"><h3>Income vs expenses</h3></div><div class="ex-chart-wrap"><canvas id="ex-chart-ie"></canvas></div></div>' +
          '<div class="ex-card"><div class="ex-card-head"><h3>By category</h3><span class="ex-muted">This month</span></div><div class="ex-chart-wrap ex-chart-donut"><canvas id="ex-chart-cat"></canvas></div></div>' +
        '</div>' +
        '<div class="ex-card"><div class="ex-card-head"><h3>Recent transactions</h3><button type="button" class="ex-link" data-ex-goto="transactions">View all</button></div>' +
        renderMiniTxList(txs().slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0); }).slice(0, 5)) +
        '</div>';

      paintTrendChart('ex-chart-trend', 6);
      paintIncomeExpenseChart('ex-chart-ie', ym);
      paintCategoryDonut('ex-chart-cat', monthTx, function (cat) {
        ui().tab = 'transactions';
        ui().txCategory = cat;
        ui().txPage = 1;
        save();
        render();
      });
    }

    function card(label, value, icon, valueClass, sub) {
      return '<div class="ex-stat-card">' +
        '<div class="ex-stat-top"><span class="ex-stat-label">' + esc(label) + '</span>' +
        '<span class="ex-stat-icon"><i data-lucide="' + icon + '"></i></span></div>' +
        '<p class="ex-stat-value ' + (valueClass || '') + '">' + value + '</p>' +
        '<p class="ex-stat-sub">' + sub + '</p></div>';
    }

    function renderMiniTxList(list) {
      if (!list.length) return '<div class="ex-empty">No transactions yet. Add your first entry.</div>';
      return '<div class="ex-mini-list">' + list.map(function (ex) {
        var meta = CATEGORY_META[ex.category] || CATEGORY_META.Other;
        return '<div class="ex-mini-row">' +
          '<span class="ex-cat-dot" style="background:' + meta.color + '"></span>' +
          '<div class="ex-mini-main"><strong>' + esc(ex.title) + '</strong><span>' + esc(ex.category) + ' · ' + esc(ex.date) + '</span></div>' +
          '<span class="' + (ex.type === 'income' ? 'ex-income' : 'ex-expense') + ' tabular">' + (ex.type === 'income' ? '+' : '−') + money(ex.amount) + '</span></div>';
      }).join('') + '</div>';
    }

    function paintTrendChart(canvasId, months) {
      var canvas = document.getElementById(canvasId);
      if (!canvas) return;
      var end = today();
      var startD = new Date();
      startD.setMonth(startD.getMonth() - (months - 1), 1);
      var from = formatLocalDate(startD);
      var keys = monthSeries(from, end);
      var expenseData = keys.map(function (k) { return expenseSum(filterByMonth(txs(), k)); });
      var incomeData = keys.map(function (k) { return incomeSum(filterByMonth(txs(), k)); });
      upsertChart(canvasId, canvas, {
        type: 'line',
        data: {
          labels: keys.map(function (k) {
            var p = k.split('-');
            return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(p[1]) - 1] + ' ' + p[0].slice(2);
          }),
          datasets: [
            { label: 'Expenses', data: expenseData, borderColor: '#F87171', backgroundColor: 'rgba(248,113,113,0.12)', tension: 0.35, fill: true, pointRadius: 3 },
            { label: 'Income', data: incomeData, borderColor: '#34D399', backgroundColor: 'rgba(52,211,153,0.08)', tension: 0.35, fill: true, pointRadius: 3 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 600 },
          plugins: {
            legend: { labels: { color: '#A1A1AA', boxWidth: 12 } },
            tooltip: {
              callbacks: {
                label: function (ctx) { return ctx.dataset.label + ': ' + money(ctx.parsed.y); }
              }
            }
          },
          scales: {
            x: { ticks: { color: '#71717A' }, grid: { color: '#1a1a1f' } },
            y: { ticks: { color: '#71717A', callback: function (v) { return money(v); } }, grid: { color: '#1a1a1f' } }
          }
        }
      });
    }

    function paintIncomeExpenseChart(canvasId, ym) {
      var canvas = document.getElementById(canvasId);
      if (!canvas) return;
      var keys = [];
      for (var i = 5; i >= 0; i--) keys.push(addMonths(ym, -i));
      upsertChart(canvasId, canvas, {
        type: 'bar',
        data: {
          labels: keys.map(function (k) { return k.slice(5); }),
          datasets: [
            { label: 'Income', data: keys.map(function (k) { return incomeSum(filterByMonth(txs(), k)); }), backgroundColor: '#34D399', borderRadius: 4 },
            { label: 'Expenses', data: keys.map(function (k) { return expenseSum(filterByMonth(txs(), k)); }), backgroundColor: '#F87171', borderRadius: 4 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 500 },
          plugins: {
            legend: { labels: { color: '#A1A1AA', boxWidth: 12 } },
            tooltip: { callbacks: { label: function (ctx) { return ctx.dataset.label + ': ' + money(ctx.parsed.y); } } }
          },
          scales: {
            x: { ticks: { color: '#71717A' }, grid: { display: false } },
            y: { ticks: { color: '#71717A', callback: function (v) { return money(v); } }, grid: { color: '#1a1a1f' } }
          }
        }
      });
    }

    function paintCategoryDonut(canvasId, list, onClick) {
      var canvas = document.getElementById(canvasId);
      if (!canvas) return;
      var byCat = {};
      list.filter(function (ex) { return ex.type === 'expense'; }).forEach(function (ex) {
        byCat[ex.category] = (byCat[ex.category] || 0) + (Number(ex.amount) || 0);
      });
      var labels = Object.keys(byCat).filter(function (k) { return byCat[k] > 0; });
      if (!labels.length) {
        labels = ['No data'];
        byCat = { 'No data': 1 };
      }
      var colors = labels.map(function (l) { return (CATEGORY_META[l] || CATEGORY_META.Other).color; });
      var total = labels.reduce(function (a, l) { return a + byCat[l]; }, 0);
      upsertChart(canvasId, canvas, {
        type: 'doughnut',
        data: {
          labels: labels,
          datasets: [{ data: labels.map(function (l) { return byCat[l]; }), backgroundColor: colors, borderWidth: 0 }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: {
            legend: { position: 'right', labels: { color: '#A1A1AA', boxWidth: 10, font: { size: 11 } } },
            tooltip: {
              callbacks: {
                label: function (ctx) {
                  var v = ctx.parsed;
                  var pct = total ? Math.round((v / total) * 1000) / 10 : 0;
                  return ctx.label + ': ' + money(v) + ' (' + pct + '%)';
                }
              }
            }
          },
          onClick: function (_e, elements) {
            if (!onClick || !elements.length) return;
            var idx = elements[0].index;
            var cat = labels[idx];
            if (cat && cat !== 'No data') onClick(cat);
          }
        }
      });
    }

    function renderTransactions(container) {
      var u = ui();
      var list = getFilteredTransactions();
      var pages = Math.max(1, Math.ceil(list.length / TX_PAGE_SIZE));
      if (u.txPage > pages) u.txPage = pages;
      var page = u.txPage;
      var slice = list.slice((page - 1) * TX_PAGE_SIZE, page * TX_PAGE_SIZE);
      var catOpts = ['<option value="all">All categories</option>'].concat(ALL_CATEGORIES.map(function (c) {
        return '<option value="' + esc(c) + '"' + (u.txCategory === c ? ' selected' : '') + '>' + esc(c) + '</option>';
      })).join('');
      var payOpts = ['<option value="all">All methods</option>'].concat(PAYMENT_METHODS.map(function (p) {
        return '<option value="' + p.id + '"' + (u.txPayment === p.id ? ' selected' : '') + '>' + p.label + '</option>';
      })).join('');

      container.innerHTML =
        '<div class="ex-toolbar">' +
          '<div class="ex-filters">' +
            '<input type="search" id="ex-tx-search" class="ex-input" placeholder="Search transactions…" value="' + esc(u.txQuery) + '" aria-label="Search transactions">' +
            '<select id="ex-tx-filter-type" class="ex-input" aria-label="Type">' +
              '<option value="all"' + (u.txType === 'all' ? ' selected' : '') + '>All types</option>' +
              '<option value="expense"' + (u.txType === 'expense' ? ' selected' : '') + '>Expense</option>' +
              '<option value="income"' + (u.txType === 'income' ? ' selected' : '') + '>Income</option>' +
            '</select>' +
            '<select id="ex-tx-filter-cat" class="ex-input" aria-label="Category">' + catOpts + '</select>' +
            '<select id="ex-tx-filter-pay" class="ex-input" aria-label="Payment">' + payOpts + '</select>' +
            '<input type="date" id="ex-tx-from" class="ex-input" value="' + esc(u.txFrom) + '" aria-label="From date">' +
            '<input type="date" id="ex-tx-to" class="ex-input" value="' + esc(u.txTo) + '" aria-label="To date">' +
            '<select id="ex-tx-sort" class="ex-input" aria-label="Sort">' +
              '<option value="date_desc"' + (u.txSort === 'date_desc' ? ' selected' : '') + '>Date ↓</option>' +
              '<option value="date_asc"' + (u.txSort === 'date_asc' ? ' selected' : '') + '>Date ↑</option>' +
              '<option value="amount_desc"' + (u.txSort === 'amount_desc' ? ' selected' : '') + '>Amount ↓</option>' +
              '<option value="amount_asc"' + (u.txSort === 'amount_asc' ? ' selected' : '') + '>Amount ↑</option>' +
            '</select>' +
          '</div>' +
          '<button type="button" class="ex-btn ex-btn-primary" data-ex-add-tx><i data-lucide="plus"></i> Add</button>' +
        '</div>' +
        (slice.length ? (
          '<div class="ex-table-wrap"><table class="ex-table"><thead><tr>' +
            '<th>Description</th><th>Category</th><th>Date</th><th>Payment</th><th>Amount</th><th>Type</th><th>Actions</th>' +
          '</tr></thead><tbody>' +
          slice.map(function (ex) {
            var meta = CATEGORY_META[ex.category] || CATEGORY_META.Other;
            return '<tr>' +
              '<td><div class="ex-td-title">' + esc(ex.title) + '</div>' +
                (ex.notes ? '<div class="ex-td-sub">' + esc(ex.notes) + '</div>' : '') +
                (ex.tags && ex.tags.length ? '<div class="ex-tags">' + ex.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
              '</td>' +
              '<td><span class="ex-pill" style="--c:' + meta.color + '">' + esc(ex.category) + '</span></td>' +
              '<td class="tabular">' + esc(ex.date) + '</td>' +
              '<td>' + esc(paymentLabel(ex.paymentMethod)) + '</td>' +
              '<td class="tabular ' + (ex.type === 'income' ? 'ex-income' : 'ex-expense') + '">' + (ex.type === 'income' ? '+' : '−') + money(ex.amount) + '</td>' +
              '<td><span class="ex-type-badge ' + ex.type + '">' + esc(ex.type) + '</span></td>' +
              '<td class="ex-actions">' +
                '<button type="button" class="ex-icon-btn" data-ex-edit="' + esc(ex.id) + '" title="Edit" aria-label="Edit"><i data-lucide="pencil"></i></button>' +
                '<button type="button" class="ex-icon-btn danger" data-ex-del="' + esc(ex.id) + '" title="Delete" aria-label="Delete"><i data-lucide="trash-2"></i></button>' +
              '</td></tr>';
          }).join('') +
          '</tbody></table></div>' +
          '<div class="ex-pagination">' +
            '<button type="button" class="ex-btn" data-ex-page="prev" ' + (page <= 1 ? 'disabled' : '') + '>Prev</button>' +
            '<span class="ex-muted">Page ' + page + ' / ' + pages + ' · ' + list.length + ' results</span>' +
            '<button type="button" class="ex-btn" data-ex-page="next" ' + (page >= pages ? 'disabled' : '') + '>Next</button>' +
          '</div>'
        ) : '<div class="ex-empty"><i data-lucide="inbox"></i><p>No transactions match your filters</p><button type="button" class="ex-btn ex-btn-primary" data-ex-add-tx>Add transaction</button></div>');
    }

    function renderAnalytics(container) {
      var u = ui();
      var range = analyticsDateRange();
      var list = txs().filter(function (ex) { return inRange(ex.date, range.from, range.to); });
      var income = incomeSum(list);
      var expenses = expenseSum(list);
      var savings = income > 0 ? Math.round(((income - expenses) / income) * 1000) / 10 : 0;
      var budget = Number(state().monthlyBudget) || 0;
      var monthList = filterByMonth(txs(), u.analyticsMonth);
      var monthExp = expenseSum(monthList);
      var highest = list.filter(function (ex) { return ex.type === 'expense'; }).slice().sort(function (a, b) { return b.amount - a.amount; })[0];
      var byCat = {};
      list.filter(function (ex) { return ex.type === 'expense'; }).forEach(function (ex) {
        byCat[ex.category] = (byCat[ex.category] || 0) + ex.amount;
      });
      var topCat = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; })[0];
      var days = {};
      list.filter(function (ex) { return ex.type === 'expense'; }).forEach(function (ex) {
        days[ex.date] = (days[ex.date] || 0) + ex.amount;
      });
      var dayCount = Object.keys(days).length || 1;
      var avgDaily = expenseSum(list) / dayCount;

      container.innerHTML =
        '<div class="ex-toolbar">' +
          '<div class="ex-filters">' +
            '<select id="ex-an-range" class="ex-input" aria-label="Range">' +
              '<option value="6m"' + (u.analyticsRange === '6m' ? ' selected' : '') + '>Last 6 months</option>' +
              '<option value="12m"' + (u.analyticsRange === '12m' ? ' selected' : '') + '>Last 12 months</option>' +
              '<option value="custom"' + (u.analyticsRange === 'custom' ? ' selected' : '') + '>Custom range</option>' +
            '</select>' +
            '<input type="date" id="ex-an-from" class="ex-input" value="' + esc(u.analyticsFrom) + '" ' + (u.analyticsRange !== 'custom' ? 'disabled' : '') + '>' +
            '<input type="date" id="ex-an-to" class="ex-input" value="' + esc(u.analyticsTo) + '" ' + (u.analyticsRange !== 'custom' ? 'disabled' : '') + '>' +
            '<input type="month" id="ex-an-month" class="ex-input" value="' + esc(u.analyticsMonth) + '" aria-label="Daily chart month">' +
          '</div>' +
        '</div>' +
        '<div class="ex-grid-stats ex-grid-stats-4">' +
          card('Income', money(income), 'trending-up', 'ex-income', esc(range.from) + ' → ' + esc(range.to)) +
          card('Expenses', money(expenses), 'trending-down', 'ex-expense', 'Avg daily ' + money(avgDaily)) +
          card('Savings %', income > 0 ? savings + '%' : '—', 'percent', savings >= 0 ? 'ex-income' : 'ex-expense', 'Income-based') +
          card('Budget use', budget ? Math.min(999, Math.round((monthExp / budget) * 100)) + '%' : '—', 'gauge', monthExp > budget && budget ? 'ex-expense' : 'ex-accent', 'Month ' + esc(u.analyticsMonth)) +
        '</div>' +
        '<div class="ex-insight-row">' +
          '<div class="ex-card ex-insight"><span class="ex-muted">Highest expense</span><strong>' + (highest ? esc(highest.title) + ' · ' + money(highest.amount) : '—') + '</strong></div>' +
          '<div class="ex-card ex-insight"><span class="ex-muted">Top category</span><strong>' + (topCat ? esc(topCat) + ' · ' + money(byCat[topCat]) : '—') + '</strong></div>' +
          '<div class="ex-card ex-insight"><span class="ex-muted">Net</span><strong class="' + (income - expenses >= 0 ? 'ex-income' : 'ex-expense') + '">' + money(income - expenses) + '</strong></div>' +
        '</div>' +
        '<div class="ex-grid-charts">' +
          '<div class="ex-card"><div class="ex-card-head"><h3>Spending trend</h3></div><div class="ex-chart-wrap"><canvas id="ex-an-trend"></canvas></div></div>' +
          '<div class="ex-card"><div class="ex-card-head"><h3>Income vs expenses</h3></div><div class="ex-chart-wrap"><canvas id="ex-an-ie"></canvas></div></div>' +
          '<div class="ex-card"><div class="ex-card-head"><h3>Categories</h3></div><div class="ex-chart-wrap ex-chart-donut"><canvas id="ex-an-cat"></canvas></div></div>' +
          '<div class="ex-card"><div class="ex-card-head"><h3>Daily spending</h3><span class="ex-muted">' + esc(u.analyticsMonth) + '</span></div><div class="ex-chart-wrap"><canvas id="ex-an-daily"></canvas></div></div>' +
          '<div class="ex-card"><div class="ex-card-head"><h3>Budget vs actual</h3></div><div class="ex-chart-wrap"><canvas id="ex-an-budget"></canvas></div></div>' +
          '<div class="ex-card"><div class="ex-card-head"><h3>Savings trend</h3></div><div class="ex-chart-wrap"><canvas id="ex-an-savings"></canvas></div></div>' +
        '</div>';

      var keys = monthSeries(range.from, range.to);
      paintGenericLine('ex-an-trend', keys, [
        { label: 'Expenses', color: '#F87171', data: keys.map(function (k) { return expenseSum(filterByMonth(txs(), k)); }) }
      ]);
      paintGenericBar('ex-an-ie', keys.map(function (k) { return k.slice(5); }), [
        { label: 'Income', color: '#34D399', data: keys.map(function (k) { return incomeSum(filterByMonth(txs(), k)); }) },
        { label: 'Expenses', color: '#F87171', data: keys.map(function (k) { return expenseSum(filterByMonth(txs(), k)); }) }
      ]);
      paintCategoryDonut('ex-an-cat', list, function (cat) {
        ui().tab = 'transactions';
        ui().txCategory = cat;
        ui().txFrom = range.from;
        ui().txTo = range.to;
        ui().txPage = 1;
        save();
        render();
      });
      paintDailyChart('ex-an-daily', u.analyticsMonth);
      paintBudgetActual('ex-an-budget', u.analyticsMonth);
      paintGenericLine('ex-an-savings', keys, [
        {
          label: 'Savings',
          color: '#8B5CF6',
          data: keys.map(function (k) {
            var m = filterByMonth(txs(), k);
            return incomeSum(m) - expenseSum(m);
          })
        }
      ]);
    }

    function paintGenericLine(id, keys, datasets) {
      var canvas = document.getElementById(id);
      if (!canvas) return;
      upsertChart(id, canvas, {
        type: 'line',
        data: {
          labels: keys.map(function (k) { return k.slice(5); }),
          datasets: datasets.map(function (ds) {
            return {
              label: ds.label,
              data: ds.data,
              borderColor: ds.color,
              backgroundColor: ds.color + '22',
              tension: 0.35,
              fill: true,
              pointRadius: 2
            };
          })
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: '#A1A1AA', boxWidth: 12 } },
            tooltip: { callbacks: { label: function (ctx) { return ctx.dataset.label + ': ' + money(ctx.parsed.y); } } }
          },
          scales: {
            x: { ticks: { color: '#71717A' }, grid: { color: '#1a1a1f' } },
            y: { ticks: { color: '#71717A', callback: function (v) { return money(v); } }, grid: { color: '#1a1a1f' } }
          }
        }
      });
    }

    function paintGenericBar(id, labels, datasets) {
      var canvas = document.getElementById(id);
      if (!canvas) return;
      upsertChart(id, canvas, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: datasets.map(function (ds) {
            return { label: ds.label, data: ds.data, backgroundColor: ds.color, borderRadius: 4 };
          })
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: '#A1A1AA', boxWidth: 12 } },
            tooltip: { callbacks: { label: function (ctx) { return ctx.dataset.label + ': ' + money(ctx.parsed.y); } } }
          },
          scales: {
            x: { ticks: { color: '#71717A' }, grid: { display: false } },
            y: { ticks: { color: '#71717A', callback: function (v) { return money(v); } }, grid: { color: '#1a1a1f' } }
          }
        }
      });
    }

    function paintDailyChart(id, ym) {
      var canvas = document.getElementById(id);
      if (!canvas) return;
      var dim = daysInMonth(ym);
      var labels = [];
      var data = [];
      for (var d = 1; d <= dim; d++) {
        var ds = ym + '-' + pad2(d);
        labels.push(String(d));
        data.push(expenseSum(txs().filter(function (ex) { return ex.date === ds && ex.type === 'expense'; })));
      }
      upsertChart(id, canvas, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [{ label: 'Spending', data: data, backgroundColor: '#F87171', borderRadius: 3 }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: function (ctx) { return money(ctx.parsed.y); } } }
          },
          scales: {
            x: { ticks: { color: '#71717A', maxRotation: 0, autoSkip: true, maxTicksLimit: 15 }, grid: { display: false } },
            y: { ticks: { color: '#71717A', callback: function (v) { return money(v); } }, grid: { color: '#1a1a1f' } }
          },
          onClick: function (_e, elements) {
            if (!elements.length) return;
            var day = pad2(elements[0].index + 1);
            var date = ym + '-' + day;
            ui().tab = 'transactions';
            ui().txFrom = date;
            ui().txTo = date;
            ui().txPage = 1;
            save();
            render();
          }
        }
      });
    }

    function paintBudgetActual(id, ym) {
      var canvas = document.getElementById(id);
      if (!canvas) return;
      var budgets = state().budgets || [];
      var monthTx = filterByMonth(txs(), ym).filter(function (ex) { return ex.type === 'expense'; });
      var labels = [];
      var limits = [];
      var actuals = [];
      if (state().monthlyBudget > 0) {
        labels.push('Overall');
        limits.push(state().monthlyBudget);
        actuals.push(expenseSum(monthTx));
      }
      budgets.forEach(function (b) {
        labels.push(b.category);
        limits.push(b.limit);
        actuals.push(expenseSum(monthTx.filter(function (ex) { return ex.category === b.category; })));
      });
      if (!labels.length) {
        labels = ['No budgets'];
        limits = [0];
        actuals = [expenseSum(monthTx)];
      }
      paintGenericBar(id, labels, [
        { label: 'Budget', color: '#8B5CF6', data: limits },
        { label: 'Actual', color: '#F87171', data: actuals }
      ]);
    }

    function budgetStatus(spent, limit) {
      if (!(limit > 0)) return { pct: 0, level: 'ok', label: 'No limit' };
      var pct = Math.round((spent / limit) * 1000) / 10;
      if (pct >= 100) return { pct: pct, level: 'over', label: 'Exceeded' };
      if (pct >= 90) return { pct: pct, level: 'crit', label: '90%+' };
      if (pct >= 75) return { pct: pct, level: 'warn', label: '75%+' };
      return { pct: pct, level: 'ok', label: pct + '%' };
    }

    function renderBudgets(container) {
      var ym = today().slice(0, 7);
      var monthTx = filterByMonth(txs(), ym).filter(function (ex) { return ex.type === 'expense'; });
      var overall = Number(state().monthlyBudget) || 0;
      var spentAll = expenseSum(monthTx);
      var st = budgetStatus(spentAll, overall);
      var budgets = state().budgets || [];
      var histKeys = [];
      for (var i = 5; i >= 0; i--) histKeys.push(addMonths(ym, -i));

      container.innerHTML =
        '<div class="ex-card ex-budget-overall">' +
          '<div class="ex-card-head"><h3>Overall monthly budget</h3><span class="ex-muted">' + esc(ym) + '</span></div>' +
          '<div class="ex-budget-edit-row">' +
            '<input type="number" id="ex-monthly-budget" class="ex-input" min="0" step="0.01" value="' + (overall || '') + '" placeholder="Set monthly budget">' +
            '<button type="button" class="ex-btn ex-btn-primary" id="ex-save-monthly-budget">Save</button>' +
          '</div>' +
          (overall > 0 ? progressBlock('Overall', spentAll, overall, st) : '<p class="ex-muted">Set a monthly budget to track utilization.</p>') +
        '</div>' +
        '<div class="ex-card">' +
          '<div class="ex-card-head"><h3>Category budgets</h3><button type="button" class="ex-btn ex-btn-primary" id="ex-add-budget"><i data-lucide="plus"></i> Add</button></div>' +
          '<div id="ex-budget-form" class="hidden ex-inline-form">' +
            '<select id="ex-budget-cat" class="ex-input">' + EXPENSE_CATEGORIES.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('') + '</select>' +
            '<input type="number" id="ex-budget-limit" class="ex-input" min="0.01" step="0.01" placeholder="Limit">' +
            '<button type="button" class="ex-btn ex-btn-primary" id="ex-budget-save">Save category</button>' +
            '<button type="button" class="ex-btn" id="ex-budget-cancel">Cancel</button>' +
          '</div>' +
          (budgets.length ? '<div class="ex-budget-list">' + budgets.map(function (b) {
            var spent = expenseSum(monthTx.filter(function (ex) { return ex.category === b.category; }));
            var bs = budgetStatus(spent, b.limit);
            return '<div class="ex-budget-item" data-budget-id="' + esc(b.id) + '">' +
              progressBlock(b.category, spent, b.limit, bs) +
              '<div class="ex-actions">' +
                '<button type="button" class="ex-icon-btn" data-budget-edit="' + esc(b.id) + '" aria-label="Edit"><i data-lucide="pencil"></i></button>' +
                '<button type="button" class="ex-icon-btn danger" data-budget-del="' + esc(b.id) + '" aria-label="Delete"><i data-lucide="trash-2"></i></button>' +
              '</div></div>';
          }).join('') + '</div>' : '<div class="ex-empty">No category budgets yet</div>') +
        '</div>' +
        '<div class="ex-card">' +
          '<div class="ex-card-head"><h3>Monthly history</h3><span class="ex-muted">Last 6 months</span></div>' +
          '<div class="ex-hist-table"><table class="ex-table"><thead><tr><th>Month</th><th>Spent</th><th>Budget</th><th>Utilization</th></tr></thead><tbody>' +
          histKeys.map(function (k) {
            var spent = expenseSum(filterByMonth(txs(), k).filter(function (ex) { return ex.type === 'expense'; }));
            var bs = budgetStatus(spent, overall);
            return '<tr><td>' + esc(k) + '</td><td class="tabular">' + money(spent) + '</td><td class="tabular">' + (overall ? money(overall) : '—') + '</td><td><span class="ex-budget-badge ' + bs.level + '">' + bs.label + '</span></td></tr>';
          }).join('') +
          '</tbody></table></div>' +
        '</div>' +
        '<div class="ex-card">' +
          '<div class="ex-card-head"><h3>Recurring transactions</h3><button type="button" class="ex-btn ex-btn-primary" id="ex-add-recurring"><i data-lucide="repeat"></i> Add</button></div>' +
          '<div id="ex-recurring-form" class="hidden ex-recurring-form"></div>' +
          renderRecurringList() +
        '</div>';
    }

    function progressBlock(label, spent, limit, st) {
      var width = Math.min(100, st.pct);
      return '<div class="ex-progress-block">' +
        '<div class="ex-progress-head"><strong>' + esc(label) + '</strong><span class="ex-budget-badge ' + st.level + '">' + st.label + '</span></div>' +
        '<div class="ex-progress-track"><div class="ex-progress-fill ' + st.level + '" style="width:' + width + '%"></div></div>' +
        '<div class="ex-progress-meta"><span>Spent ' + money(spent) + '</span><span>Limit ' + money(limit) + '</span><span>Left ' + money(Math.max(0, limit - spent)) + '</span></div>' +
      '</div>';
    }

    function renderRecurringList() {
      var list = state().recurring || [];
      if (!list.length) return '<div class="ex-empty">No recurring rules. Add rent, salary, or subscriptions.</div>';
      return '<div class="ex-recurring-list">' + list.map(function (r) {
        return '<div class="ex-recurring-row">' +
          '<div><strong>' + esc(r.title) + '</strong><span class="ex-muted">' + esc(r.frequency) + ' · ' + esc(r.category) + ' · starts ' + esc(r.startDate) + (r.endDate ? ' → ' + esc(r.endDate) : '') + '</span></div>' +
          '<span class="tabular ' + (r.type === 'income' ? 'ex-income' : 'ex-expense') + '">' + money(r.amount) + '</span>' +
          '<div class="ex-actions">' +
            '<button type="button" class="ex-icon-btn" data-rec-edit="' + esc(r.id) + '" aria-label="Edit"><i data-lucide="pencil"></i></button>' +
            '<button type="button" class="ex-icon-btn danger" data-rec-del="' + esc(r.id) + '" aria-label="Delete"><i data-lucide="trash-2"></i></button>' +
          '</div></div>';
      }).join('') + '</div>';
    }

    function showRecurringForm(rule) {
      var box = document.getElementById('ex-recurring-form');
      if (!box) return;
      ui().editingRecurringId = rule ? rule.id : null;
      var type = rule ? rule.type : 'expense';
      box.classList.remove('hidden');
      box.innerHTML =
        '<input type="text" id="ex-rec-title" class="ex-input" placeholder="Description" value="' + esc(rule ? rule.title : '') + '">' +
        '<input type="number" id="ex-rec-amount" class="ex-input" min="0.01" step="0.01" placeholder="Amount" value="' + (rule ? rule.amount : '') + '">' +
        '<select id="ex-rec-type" class="ex-input"><option value="expense">Expense</option><option value="income">Income</option></select>' +
        '<select id="ex-rec-cat" class="ex-input"></select>' +
        '<select id="ex-rec-pay" class="ex-input">' + PAYMENT_METHODS.map(function (p) { return '<option value="' + p.id + '">' + p.label + '</option>'; }).join('') + '</select>' +
        '<select id="ex-rec-freq" class="ex-input">' + FREQUENCIES.map(function (f) { return '<option value="' + f.id + '">' + f.label + '</option>'; }).join('') + '</select>' +
        '<input type="date" id="ex-rec-start" class="ex-input" value="' + esc(rule ? rule.startDate : today()) + '">' +
        '<input type="date" id="ex-rec-end" class="ex-input" value="' + esc(rule && rule.endDate ? rule.endDate : '') + '" title="Optional end">' +
        '<button type="button" class="ex-btn ex-btn-primary" id="ex-rec-save">Save rule</button>' +
        '<button type="button" class="ex-btn" id="ex-rec-cancel">Cancel</button>';
      document.getElementById('ex-rec-type').value = type;
      fillCategorySelect(document.getElementById('ex-rec-cat'), type, rule ? rule.category : null);
      if (rule) {
        document.getElementById('ex-rec-pay').value = rule.paymentMethod;
        document.getElementById('ex-rec-freq').value = rule.frequency;
      }
      refreshIcons();
    }

    function renderCalendar(container) {
      var u = ui();
      var ym = u.calendarMonth;
      var parts = ym.split('-');
      var year = Number(parts[0]);
      var month = Number(parts[1]) - 1;
      var first = new Date(year, month, 1);
      var startPad = first.getDay();
      var dim = daysInMonth(ym);
      var monthTx = filterByMonth(txs(), ym);
      var dayTotals = {};
      var maxDay = 0;
      monthTx.forEach(function (ex) {
        if (ex.type !== 'expense') return;
        dayTotals[ex.date] = (dayTotals[ex.date] || 0) + ex.amount;
        if (dayTotals[ex.date] > maxDay) maxDay = dayTotals[ex.date];
      });
      var selected = u.selectedDay && monthKey(u.selectedDay) === ym ? u.selectedDay : '';
      var cells = '';
      for (var i = 0; i < startPad; i++) cells += '<div class="ex-cal-cell empty"></div>';
      for (var d = 1; d <= dim; d++) {
        var ds = ym + '-' + pad2(d);
        var tot = dayTotals[ds] || 0;
        var intensity = maxDay > 0 ? tot / maxDay : 0;
        var isSel = selected === ds;
        var isToday = ds === today();
        cells += '<button type="button" class="ex-cal-cell' + (isSel ? ' selected' : '') + (isToday ? ' today' : '') + '" data-ex-day="' + ds + '" style="--heat:' + intensity.toFixed(3) + '">' +
          '<span class="ex-cal-num">' + d + '</span>' +
          (tot ? '<span class="ex-cal-amt">' + money(tot) + '</span>' : '') +
          '</button>';
      }
      var dayList = selected ? txs().filter(function (ex) { return ex.date === selected; }) : [];

      container.innerHTML =
        '<div class="ex-cal-nav">' +
          '<button type="button" class="ex-btn" id="ex-cal-prev" aria-label="Previous month"><i data-lucide="chevron-left"></i></button>' +
          '<h3>' + esc(['January','February','March','April','May','June','July','August','September','October','November','December'][month] + ' ' + year) + '</h3>' +
          '<button type="button" class="ex-btn" id="ex-cal-next" aria-label="Next month"><i data-lucide="chevron-right"></i></button>' +
          '<button type="button" class="ex-btn ex-btn-primary" data-ex-add-tx-day><i data-lucide="plus"></i> Add for day</button>' +
        '</div>' +
        '<div class="ex-cal-grid-head">' + ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>' +
        '<div class="ex-cal-grid">' + cells + '</div>' +
        '<div class="ex-card">' +
          '<div class="ex-card-head"><h3>' + (selected ? 'Details · ' + esc(selected) : 'Select a day') + '</h3>' +
          '<span class="ex-muted">Month spend ' + money(expenseSum(monthTx)) + '</span></div>' +
          (selected
            ? (dayList.length ? renderMiniTxList(dayList) + '<div class="ex-cal-day-actions"><button type="button" class="ex-btn" data-ex-filter-day="' + esc(selected) + '">Open in Transactions</button></div>' : '<div class="ex-empty">No transactions on this day</div>')
            : '<div class="ex-empty">Click a day to see transactions</div>') +
        '</div>';
    }

    function renderReports(container) {
      var u = ui();
      var ym = today().slice(0, 7);
      var year = today().slice(0, 4);
      var report = buildReport(u.reportType, ym, year);

      container.innerHTML =
        '<div class="ex-toolbar">' +
          '<div class="ex-filters">' +
            '<select id="ex-report-type" class="ex-input" aria-label="Report type">' +
              ['monthly','yearly','category','income_expense','budget','transactions'].map(function (t) {
                var labels = { monthly: 'Monthly', yearly: 'Yearly', category: 'Category', income_expense: 'Income / Expense', budget: 'Budget', transactions: 'Transactions' };
                return '<option value="' + t + '"' + (u.reportType === t ? ' selected' : '') + '>' + labels[t] + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<button type="button" class="ex-btn ex-btn-primary" id="ex-export-csv"><i data-lucide="file-spreadsheet"></i> Export CSV</button>' +
        '</div>' +
        '<div class="ex-card"><div class="ex-card-head"><h3>' + esc(report.title) + '</h3><span class="ex-muted">' + esc(report.subtitle) + '</span></div>' +
        '<div class="ex-table-wrap"><table class="ex-table"><thead><tr>' + report.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        (report.rows.length ? report.rows.map(function (row) {
          return '<tr>' + row.map(function (cell) { return '<td>' + cell + '</td>'; }).join('') + '</tr>';
        }).join('') : '<tr><td colspan="' + report.headers.length + '"><div class="ex-empty">No data for this report</div></td></tr>') +
        '</tbody></table></div></div>';
    }

    function buildReport(type, ym, year) {
      if (type === 'yearly') {
        var yList = txs().filter(function (ex) { return (ex.date || '').slice(0, 4) === year; });
        return {
          title: 'Yearly report ' + year,
          subtitle: 'All transactions this year',
          headers: ['Metric', 'Value'],
          rows: [
            ['Income', money(incomeSum(yList))],
            ['Expenses', money(expenseSum(yList))],
            ['Net', money(incomeSum(yList) - expenseSum(yList))],
            ['Transactions', String(yList.length)]
          ],
          csvHeaders: ['Metric', 'Value'],
          csvRows: [
            ['Income', String(incomeSum(yList))],
            ['Expenses', String(expenseSum(yList))],
            ['Net', String(incomeSum(yList) - expenseSum(yList))],
            ['Transactions', String(yList.length)]
          ]
        };
      }
      if (type === 'category') {
        var byCat = {};
        txs().filter(function (ex) { return ex.type === 'expense' && monthKey(ex.date) === ym; }).forEach(function (ex) {
          byCat[ex.category] = (byCat[ex.category] || 0) + ex.amount;
        });
        var cats = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
        return {
          title: 'Category report',
          subtitle: ym,
          headers: ['Category', 'Amount'],
          rows: cats.map(function (c) { return [esc(c), money(byCat[c])]; }),
          csvHeaders: ['Category', 'Amount'],
          csvRows: cats.map(function (c) { return [c, String(byCat[c])]; })
        };
      }
      if (type === 'income_expense') {
        var keys = [];
        for (var i = 11; i >= 0; i--) keys.push(addMonths(ym, -i));
        return {
          title: 'Income vs expenses',
          subtitle: 'Last 12 months',
          headers: ['Month', 'Income', 'Expenses', 'Net'],
          rows: keys.map(function (k) {
            var m = filterByMonth(txs(), k);
            return [esc(k), money(incomeSum(m)), money(expenseSum(m)), money(incomeSum(m) - expenseSum(m))];
          }),
          csvHeaders: ['Month', 'Income', 'Expenses', 'Net'],
          csvRows: keys.map(function (k) {
            var m = filterByMonth(txs(), k);
            return [k, String(incomeSum(m)), String(expenseSum(m)), String(incomeSum(m) - expenseSum(m))];
          })
        };
      }
      if (type === 'budget') {
        var monthTx = filterByMonth(txs(), ym).filter(function (ex) { return ex.type === 'expense'; });
        var rows = [];
        var csvRows = [];
        if (state().monthlyBudget > 0) {
          var spent = expenseSum(monthTx);
          rows.push(['Overall', money(state().monthlyBudget), money(spent), money(state().monthlyBudget - spent)]);
          csvRows.push(['Overall', String(state().monthlyBudget), String(spent), String(state().monthlyBudget - spent)]);
        }
        (state().budgets || []).forEach(function (b) {
          var s = expenseSum(monthTx.filter(function (ex) { return ex.category === b.category; }));
          rows.push([esc(b.category), money(b.limit), money(s), money(b.limit - s)]);
          csvRows.push([b.category, String(b.limit), String(s), String(b.limit - s)]);
        });
        return {
          title: 'Budget report',
          subtitle: ym,
          headers: ['Budget', 'Limit', 'Spent', 'Remaining'],
          rows: rows,
          csvHeaders: ['Budget', 'Limit', 'Spent', 'Remaining'],
          csvRows: csvRows
        };
      }
      if (type === 'transactions') {
        var list = txs().slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
        return {
          title: 'Transaction report',
          subtitle: 'All time',
          headers: ['Date', 'Description', 'Category', 'Type', 'Payment', 'Amount'],
          rows: list.map(function (ex) {
            return [esc(ex.date), esc(ex.title), esc(ex.category), esc(ex.type), esc(paymentLabel(ex.paymentMethod)), money(ex.amount)];
          }),
          csvHeaders: ['Date', 'Description', 'Category', 'Type', 'Payment', 'Amount', 'Notes', 'Tags'],
          csvRows: list.map(function (ex) {
            return [ex.date, ex.title, ex.category, ex.type, paymentLabel(ex.paymentMethod), String(ex.amount), ex.notes || '', (ex.tags || []).join('|')];
          })
        };
      }
      // monthly default
      var mList = filterByMonth(txs(), ym);
      return {
        title: 'Monthly report',
        subtitle: ym,
        headers: ['Metric', 'Value'],
        rows: [
          ['Income', money(incomeSum(mList))],
          ['Expenses', money(expenseSum(mList))],
          ['Net', money(incomeSum(mList) - expenseSum(mList))],
          ['Budget', state().monthlyBudget ? money(state().monthlyBudget) : '—'],
          ['Transactions', String(mList.length)]
        ],
        csvHeaders: ['Metric', 'Value'],
        csvRows: [
          ['Income', String(incomeSum(mList))],
          ['Expenses', String(expenseSum(mList))],
          ['Net', String(incomeSum(mList) - expenseSum(mList))],
          ['Budget', String(state().monthlyBudget || 0)],
          ['Transactions', String(mList.length)]
        ]
      };
    }

    function exportCsv() {
      var u = ui();
      var report = buildReport(u.reportType, today().slice(0, 7), today().slice(0, 4));
      function csvEscape(val) {
        var s = String(val == null ? '' : val);
        if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
        return s;
      }
      var lines = [report.csvHeaders.map(csvEscape).join(',')].concat(
        report.csvRows.map(function (row) { return row.map(csvEscape).join(','); })
      );
      var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'taskflow-' + u.reportType + '-report-' + today() + '.csv';
      a.click();
      URL.revokeObjectURL(url);
      toast('CSV exported');
    }

    function renderShell() {
      if (!root) return;
      var u = ui();
      var tabs = [
        { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
        { id: 'transactions', label: 'Transactions', icon: 'list' },
        { id: 'analytics', label: 'Analytics', icon: 'chart-column' },
        { id: 'budgets', label: 'Budgets', icon: 'piggy-bank' },
        { id: 'calendar', label: 'Calendar', icon: 'calendar-days' },
        { id: 'reports', label: 'Reports', icon: 'file-text' }
      ];
      var currency = state().currency || 'INR';

      root.innerHTML =
        '<div class="ex-dash">' +
          '<div class="ex-dash-top">' +
            '<div class="ex-tabs" role="tablist">' + tabs.map(function (t) {
              return '<button type="button" role="tab" class="ex-tab' + (u.tab === t.id ? ' active' : '') + '" data-ex-tab="' + t.id + '" aria-selected="' + (u.tab === t.id) + '">' +
                '<i data-lucide="' + t.icon + '"></i><span>' + t.label + '</span></button>';
            }).join('') + '</div>' +
            '<div class="ex-top-actions">' +
              '<label class="ex-currency-label">Currency' +
                '<select id="currency-select" class="ex-input" aria-label="Currency">' +
                  '<option value="INR"' + (currency === 'INR' ? ' selected' : '') + '>INR (₹)</option>' +
                  '<option value="USD"' + (currency === 'USD' ? ' selected' : '') + '>USD ($)</option>' +
                  '<option value="EUR"' + (currency === 'EUR' ? ' selected' : '') + '>EUR (€)</option>' +
                '</select></label>' +
              '<button type="button" class="ex-btn ex-btn-primary" data-ex-add-tx><i data-lucide="plus"></i><span>Add</span></button>' +
            '</div>' +
          '</div>' +
          '<div id="ex-tab-panel" class="ex-tab-panel" role="tabpanel"></div>' +
        '</div>';

      var panel = document.getElementById('ex-tab-panel');
      destroyCharts();
      if (u.tab === 'transactions') renderTransactions(panel);
      else if (u.tab === 'analytics') renderAnalytics(panel);
      else if (u.tab === 'budgets') renderBudgets(panel);
      else if (u.tab === 'calendar') renderCalendar(panel);
      else if (u.tab === 'reports') renderReports(panel);
      else renderOverview(panel);
      refreshIcons();
    }

    function onRootClick(e) {
      var tabBtn = e.target.closest('[data-ex-tab]');
      if (tabBtn) {
        setTab(tabBtn.getAttribute('data-ex-tab'));
        return;
      }
      if (e.target.closest('[data-ex-goto]')) {
        setTab(e.target.closest('[data-ex-goto]').getAttribute('data-ex-goto'));
        return;
      }
      if (e.target.closest('[data-ex-add-tx]') || e.target.closest('[data-ex-add-tx-day]')) {
        var preset = {};
        if (e.target.closest('[data-ex-add-tx-day]')) {
          preset.date = ui().selectedDay || today();
        }
        openTxModal(null, preset);
        return;
      }
      var edit = e.target.closest('[data-ex-edit]');
      if (edit) { openTxModal(edit.getAttribute('data-ex-edit')); return; }
      var del = e.target.closest('[data-ex-del]');
      if (del) { deleteTx(del.getAttribute('data-ex-del')); return; }
      var pageBtn = e.target.closest('[data-ex-page]');
      if (pageBtn) {
        var dir = pageBtn.getAttribute('data-ex-page');
        if (dir === 'prev') ui().txPage = Math.max(1, ui().txPage - 1);
        else ui().txPage += 1;
        save();
        render();
        return;
      }
      if (e.target.closest('#ex-save-monthly-budget')) {
        var val = Math.max(0, Math.round(Number(document.getElementById('ex-monthly-budget').value) * 100) / 100);
        state().monthlyBudget = isFinite(val) ? val : 0;
        save();
        toast('Monthly budget saved');
        render();
        return;
      }
      if (e.target.closest('#ex-add-budget')) {
        document.getElementById('ex-budget-form').classList.remove('hidden');
        ui().editingBudgetId = null;
        return;
      }
      if (e.target.closest('#ex-budget-cancel')) {
        document.getElementById('ex-budget-form').classList.add('hidden');
        return;
      }
      if (e.target.closest('#ex-budget-save')) {
        var cat = document.getElementById('ex-budget-cat').value;
        var limit = Math.round(Number(document.getElementById('ex-budget-limit').value) * 100) / 100;
        if (!(limit > 0)) { toast('Enter a positive budget limit'); return; }
        var s = state();
        if (!Array.isArray(s.budgets)) s.budgets = [];
        var existing = ui().editingBudgetId ? s.budgets.find(function (b) { return b.id === ui().editingBudgetId; }) : s.budgets.find(function (b) { return b.category === cat; });
        if (existing) {
          existing.category = cat;
          existing.limit = limit;
        } else {
          s.budgets.push({ id: uid('b'), category: cat, limit: limit, createdAt: Date.now() });
        }
        ui().editingBudgetId = null;
        save();
        toast('Category budget saved');
        render();
        return;
      }
      var bedit = e.target.closest('[data-budget-edit]');
      if (bedit) {
        var bid = bedit.getAttribute('data-budget-edit');
        var b = (state().budgets || []).find(function (x) { return x.id === bid; });
        if (!b) return;
        ui().editingBudgetId = bid;
        var form = document.getElementById('ex-budget-form');
        form.classList.remove('hidden');
        document.getElementById('ex-budget-cat').value = b.category;
        document.getElementById('ex-budget-limit').value = b.limit;
        return;
      }
      var bdel = e.target.closest('[data-budget-del]');
      if (bdel) {
        var id = bdel.getAttribute('data-budget-del');
        confirmDelete('Delete this category budget?', function () {
          state().budgets = (state().budgets || []).filter(function (x) { return x.id !== id; });
          save();
          toast('Budget deleted');
          render();
        });
        return;
      }
      if (e.target.closest('#ex-add-recurring')) { showRecurringForm(null); return; }
      if (e.target.closest('#ex-rec-cancel')) {
        var rf = document.getElementById('ex-recurring-form');
        if (rf) { rf.classList.add('hidden'); rf.innerHTML = ''; }
        return;
      }
      if (e.target.closest('#ex-rec-save')) {
        var title = document.getElementById('ex-rec-title').value.trim();
        var amount = Math.round(Number(document.getElementById('ex-rec-amount').value) * 100) / 100;
        var type = document.getElementById('ex-rec-type').value === 'income' ? 'income' : 'expense';
        var category = document.getElementById('ex-rec-cat').value;
        var paymentMethod = normalizePayment(document.getElementById('ex-rec-pay').value);
        var frequency = document.getElementById('ex-rec-freq').value;
        var startDate = document.getElementById('ex-rec-start').value || today();
        var endDate = document.getElementById('ex-rec-end').value || '';
        if (!title || !(amount > 0)) { toast('Enter description and amount'); return; }
        var s2 = state();
        if (!Array.isArray(s2.recurring)) s2.recurring = [];
        var rid = ui().editingRecurringId;
        if (rid) {
          var rule = s2.recurring.find(function (r) { return r.id === rid; });
          if (rule) {
            rule.title = title; rule.amount = amount; rule.type = type; rule.category = category;
            rule.paymentMethod = paymentMethod; rule.frequency = frequency; rule.startDate = startDate; rule.endDate = endDate;
          }
        } else {
          s2.recurring.push({
            id: uid('r'), title: title, amount: amount, type: type, category: category,
            paymentMethod: paymentMethod, frequency: frequency, startDate: startDate, endDate: endDate,
            notes: '', lastGenerated: null, generatedKeys: [], createdAt: Date.now()
          });
        }
        generateRecurring(s2, api);
        save();
        toast('Recurring rule saved');
        render();
        api.renderAll && api.renderAll();
        return;
      }
      var redit = e.target.closest('[data-rec-edit]');
      if (redit) {
        var rr = (state().recurring || []).find(function (r) { return r.id === redit.getAttribute('data-rec-edit'); });
        if (rr) showRecurringForm(rr);
        return;
      }
      var rdel = e.target.closest('[data-rec-del]');
      if (rdel) {
        var rid2 = rdel.getAttribute('data-rec-del');
        confirmDelete('Delete this recurring rule? Existing generated transactions stay.', function () {
          state().recurring = (state().recurring || []).filter(function (r) { return r.id !== rid2; });
          save();
          toast('Recurring rule deleted');
          render();
        });
        return;
      }
      if (e.target.closest('#ex-cal-prev')) {
        ui().calendarMonth = addMonths(ui().calendarMonth, -1);
        save(); render(); return;
      }
      if (e.target.closest('#ex-cal-next')) {
        ui().calendarMonth = addMonths(ui().calendarMonth, 1);
        save(); render(); return;
      }
      var dayBtn = e.target.closest('[data-ex-day]');
      if (dayBtn) {
        ui().selectedDay = dayBtn.getAttribute('data-ex-day');
        save(); render(); return;
      }
      var filterDay = e.target.closest('[data-ex-filter-day]');
      if (filterDay) {
        var d = filterDay.getAttribute('data-ex-filter-day');
        ui().tab = 'transactions';
        ui().txFrom = d; ui().txTo = d; ui().txPage = 1;
        save(); render(); return;
      }
      if (e.target.closest('#ex-export-csv')) { exportCsv(); return; }
    }

    function onRootChange(e) {
      var t = e.target;
      if (!t) return;
      if (t.id === 'currency-select') {
        var next = t.value;
        if (['INR', 'USD', 'EUR'].indexOf(next) !== -1) {
          state().currency = next;
          save();
          render();
          api.renderAll && api.renderAll();
        }
        return;
      }
      if (t.id === 'ex-tx-search') { ui().txQuery = t.value; ui().txPage = 1; save(); render(); return; }
      if (t.id === 'ex-tx-filter-type') { ui().txType = t.value; ui().txPage = 1; save(); render(); return; }
      if (t.id === 'ex-tx-filter-cat') { ui().txCategory = t.value; ui().txPage = 1; save(); render(); return; }
      if (t.id === 'ex-tx-filter-pay') { ui().txPayment = t.value; ui().txPage = 1; save(); render(); return; }
      if (t.id === 'ex-tx-from') { ui().txFrom = t.value; ui().txPage = 1; save(); render(); return; }
      if (t.id === 'ex-tx-to') { ui().txTo = t.value; ui().txPage = 1; save(); render(); return; }
      if (t.id === 'ex-tx-sort') { ui().txSort = t.value; save(); render(); return; }
      if (t.id === 'ex-an-range') {
        ui().analyticsRange = t.value;
        save(); render(); return;
      }
      if (t.id === 'ex-an-from') { ui().analyticsFrom = t.value; save(); render(); return; }
      if (t.id === 'ex-an-to') { ui().analyticsTo = t.value; save(); render(); return; }
      if (t.id === 'ex-an-month') { ui().analyticsMonth = t.value; save(); render(); return; }
      if (t.id === 'ex-report-type') { ui().reportType = t.value; save(); render(); return; }
      if (t.id === 'ex-tx-type') {
        fillCategorySelect(document.getElementById('ex-tx-category'), t.value, null);
        return;
      }
      if (t.id === 'ex-rec-type') {
        fillCategorySelect(document.getElementById('ex-rec-cat'), t.value, null);
        return;
      }
    }

    function onDocKey(e) {
      if (e.key === 'Escape') {
        closeTxModal();
        var cm = document.getElementById('ex-confirm-modal');
        if (cm && !cm.classList.contains('hidden')) {
          cm.classList.add('hidden');
          cm.classList.remove('flex');
        }
      }
    }

    function bind() {
      if (bound) return;
      bound = true;
      root = document.getElementById('expense-dashboard');
      if (!root) return;
      root.addEventListener('click', onRootClick);
      root.addEventListener('change', onRootChange);
      root.addEventListener('input', function (e) {
        if (e.target && e.target.id === 'ex-tx-search') {
          ui().txQuery = e.target.value;
          ui().txPage = 1;
          // debounce light: save without full re-render on every keystroke for search field value only
        }
      });
      var searchTimer = null;
      root.addEventListener('keyup', function (e) {
        if (e.target && e.target.id === 'ex-tx-search') {
          clearTimeout(searchTimer);
          searchTimer = setTimeout(function () {
            ui().txQuery = e.target.value;
            ui().txPage = 1;
            save();
            render();
          }, 180);
        }
      });

      var cancelTx = document.getElementById('ex-tx-cancel');
      var closeTx = document.getElementById('ex-tx-close');
      // Save is handled via form submit only (avoid double-create from click + submit)
      if (cancelTx) cancelTx.addEventListener('click', closeTxModal);
      if (closeTx) closeTx.addEventListener('click', closeTxModal);
      var typeSel = document.getElementById('ex-tx-type');
      if (typeSel) typeSel.addEventListener('change', onRootChange);
      document.addEventListener('keydown', onDocKey);

      var form = document.getElementById('ex-tx-form');
      if (form) {
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          saveTxFromModal();
        });
      }
    }

    function render() {
      ensureMigrated();
      root = document.getElementById('expense-dashboard');
      if (!root) return;
      bind();
      renderShell();
    }

    function focusQuickAdd() {
      openTxModal(null, { date: today() });
    }

    return {
      render: render,
      migrate: function (s) { return migrateExpenseState(s, api); },
      focusQuickAdd: focusQuickAdd,
      destroyCharts: destroyCharts,
      openTxModal: openTxModal
    };
  }

  TaskflowExpenseDashboard.migrate = function (state, helpers) {
    return migrateExpenseState(state, helpers || {
      todayStr: function () { return formatLocalDate(new Date()); }
    });
  };

  global.TaskflowExpenseDashboard = TaskflowExpenseDashboard;
})(window);
