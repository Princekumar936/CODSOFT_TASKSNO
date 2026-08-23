(function(){
  'use strict';

  const STORAGE_KEY = 'ledger_transactions_v1';

  const CATEGORIES = {
    expense: ['Food', 'Transport', 'Housing', 'Utilities', 'Entertainment', 'Health', 'Shopping', 'Other'],
    income:  ['Salary', 'Freelance', 'Investment', 'Gift', 'Other']
  };

  // ---------- DOM refs ----------
  const balanceValue = document.getElementById('balanceValue');
  const totalIncomeEl = document.getElementById('totalIncome');
  const totalExpenseEl = document.getElementById('totalExpense');
  const incomeCountEl = document.getElementById('incomeCount');
  const expenseCountEl = document.getElementById('expenseCount');
  const savingsRateEl = document.getElementById('savingsRate');

  const form = document.getElementById('txForm');
  const formTitle = document.getElementById('formTitle');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const typeExpenseBtn = document.getElementById('typeExpenseBtn');
  const typeIncomeBtn = document.getElementById('typeIncomeBtn');
  const amountInput = document.getElementById('amountInput');
  const descInput = document.getElementById('descInput');
  const categorySelect = document.getElementById('categorySelect');
  const dateInput = document.getElementById('dateInput');
  const formError = document.getElementById('formError');
  const submitBtn = document.getElementById('submitBtn');

  const categoryBars = document.getElementById('categoryBars');
  const insightsEmpty = document.getElementById('insightsEmpty');

  const segButtons = document.querySelectorAll('.seg-btn');
  const categoryFilter = document.getElementById('categoryFilter');
  const txList = document.getElementById('txList');
  const historyEmpty = document.getElementById('historyEmpty');
  const rowTemplate = document.getElementById('txRowTemplate');

  // ---------- State ----------
  let transactions = loadTransactions();
  let currentType = 'expense';
  let editingId = null;
  let filterType = 'all';
  let filterCategory = 'all';

  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

  // ---------- Storage ----------
  function loadTransactions(){
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    }catch(e){
      console.error('Could not read transactions from storage', e);
      return [];
    }
  }

  function saveTransactions(){
    try{
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    }catch(e){
      console.error('Could not save transactions', e);
    }
  }

  // ---------- Helpers ----------
  function uid(){
    return 'tx_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function formatDate(isoStr){
    const d = new Date(isoStr + 'T00:00:00');
    if(isNaN(d)) return isoStr;
    return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  }

  function todayISO(){
    const d = new Date();
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60000);
    return local.toISOString().slice(0, 10);
  }

  function populateCategorySelect(type){
    categorySelect.innerHTML = '';
    CATEGORIES[type].forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      categorySelect.appendChild(opt);
    });
  }

  function populateCategoryFilter(){
    const used = Array.from(new Set(transactions.map(t => t.category))).sort();
    const currentValue = categoryFilter.value;
    categoryFilter.innerHTML = '<option value="all">All categories</option>';
    used.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      categoryFilter.appendChild(opt);
    });
    if(used.includes(currentValue)) categoryFilter.value = currentValue;
    else { categoryFilter.value = 'all'; filterCategory = 'all'; }
  }

  // ---------- Rendering ----------
  function renderSummary(){
    const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const balance = income - expense;

    balanceValue.textContent = currency.format(balance);
    balanceValue.classList.toggle('negative', balance < 0);

    totalIncomeEl.textContent = currency.format(income);
    totalExpenseEl.textContent = currency.format(expense);
    incomeCountEl.textContent = transactions.filter(t => t.type === 'income').length + ' entries';
    expenseCountEl.textContent = transactions.filter(t => t.type === 'expense').length + ' entries';

    if(income > 0){
      const rate = Math.round((balance / income) * 100);
      savingsRateEl.textContent = rate + '%';
    } else {
      savingsRateEl.textContent = '—';
    }
  }

  function renderInsights(){
    const expenses = transactions.filter(t => t.type === 'expense');
    if(expenses.length === 0){
      insightsEmpty.hidden = false;
      categoryBars.innerHTML = '';
      return;
    }
    insightsEmpty.hidden = true;

    const totals = {};
    expenses.forEach(t => { totals[t.category] = (totals[t.category] || 0) + t.amount; });
    const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    const max = entries[0][1];

    categoryBars.innerHTML = '';
    entries.forEach(([cat, amt]) => {
      const li = document.createElement('li');
      li.className = 'bar-row';
      li.innerHTML = `
        <div class="bar-row-top">
          <span class="cat-name">${escapeHTML(cat)}</span>
          <span class="cat-amount">${currency.format(amt)}</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${(amt / max) * 100}%"></div></div>
      `;
      categoryBars.appendChild(li);
    });
  }

  function getFilteredTransactions(){
    return transactions
      .filter(t => filterType === 'all' || t.type === filterType)
      .filter(t => filterCategory === 'all' || t.category === filterCategory)
      .sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
  }

  function renderHistory(){
    const filtered = getFilteredTransactions();
    txList.innerHTML = '';

    if(filtered.length === 0){
      historyEmpty.hidden = false;
      historyEmpty.textContent = transactions.length === 0
        ? 'No transactions yet. Add your first entry to start the tape.'
        : 'No transactions match this filter.';
      return;
    }
    historyEmpty.hidden = true;

    filtered.forEach(tx => {
      const node = rowTemplate.content.cloneNode(true);
      const li = node.querySelector('.tape-row');
      li.dataset.id = tx.id;

      li.querySelector('.tape-date').textContent = formatDate(tx.date);
      li.querySelector('.tape-desc').textContent = tx.description;
      li.querySelector('.tape-category').textContent = tx.category;

      const amountEl = li.querySelector('.tape-amount');
      amountEl.textContent = (tx.type === 'income' ? '+ ' : '− ') + currency.format(tx.amount);
      amountEl.classList.add(tx.type);

      li.querySelector('.edit-btn').addEventListener('click', () => startEdit(tx.id));
      const deleteBtn = li.querySelector('.delete-btn');
      const confirmBox = li.querySelector('.tape-confirm');
      const mainRow = li.querySelector('.tape-main');

      deleteBtn.addEventListener('click', () => {
        mainRow.hidden = true;
        confirmBox.hidden = false;
      });
      li.querySelector('.confirm-no').addEventListener('click', () => {
        mainRow.hidden = false;
        confirmBox.hidden = true;
      });
      li.querySelector('.confirm-yes').addEventListener('click', () => deleteTransaction(tx.id));

      txList.appendChild(node);
    });
  }

  function renderAll(){
    populateCategoryFilter();
    renderSummary();
    renderInsights();
    renderHistory();
  }

  function escapeHTML(str){
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ---------- Form / type toggle ----------
  function setType(type){
    currentType = type;
    typeExpenseBtn.classList.toggle('active', type === 'expense');
    typeExpenseBtn.setAttribute('aria-checked', type === 'expense');
    typeIncomeBtn.classList.toggle('active', type === 'income');
    typeIncomeBtn.setAttribute('aria-checked', type === 'income');
    const previousValue = categorySelect.value;
    populateCategorySelect(type);
    if(CATEGORIES[type].includes(previousValue)) categorySelect.value = previousValue;
  }

  typeExpenseBtn.addEventListener('click', () => setType('expense'));
  typeIncomeBtn.addEventListener('click', () => setType('income'));

  function startEdit(id){
    const tx = transactions.find(t => t.id === id);
    if(!tx) return;
    editingId = id;
    setType(tx.type);
    amountInput.value = tx.amount;
    descInput.value = tx.description;
    categorySelect.value = tx.category;
    dateInput.value = tx.date;

    formTitle.textContent = 'Edit entry';
    submitBtn.textContent = 'Update entry';
    cancelEditBtn.hidden = false;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    amountInput.focus();
  }

  function resetForm(){
    editingId = null;
    form.reset();
    setType('expense');
    dateInput.value = todayISO();
    formTitle.textContent = 'New entry';
    submitBtn.textContent = 'Add entry';
    cancelEditBtn.hidden = true;
    formError.hidden = true;
  }

  cancelEditBtn.addEventListener('click', resetForm);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = parseFloat(amountInput.value);
    const description = descInput.value.trim();
    const category = categorySelect.value;
    const date = dateInput.value;

    if(!amount || amount <= 0){
      showError('Enter an amount greater than zero.');
      return;
    }
    if(!description){
      showError('Add a short description.');
      return;
    }
    if(!date){
      showError('Pick a date for this entry.');
      return;
    }

    if(editingId){
      const tx = transactions.find(t => t.id === editingId);
      Object.assign(tx, { type: currentType, amount, description, category, date });
    } else {
      transactions.push({ id: uid(), type: currentType, amount, description, category, date });
    }

    saveTransactions();
    resetForm();
    renderAll();
  });

  function showError(msg){
    formError.textContent = msg;
    formError.hidden = false;
  }

  function deleteTransaction(id){
    transactions = transactions.filter(t => t.id !== id);
    saveTransactions();
    if(editingId === id) resetForm();
    renderAll();
  }

  // ---------- Filters ----------
  segButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      segButtons.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      filterType = btn.dataset.filterType;
      renderHistory();
    });
  });

  categoryFilter.addEventListener('change', () => {
    filterCategory = categoryFilter.value;
    renderHistory();
  });

  // ---------- Init ----------
  populateCategorySelect('expense');
  dateInput.value = todayISO();
  renderAll();

})();
