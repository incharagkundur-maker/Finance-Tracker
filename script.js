// ======== Storage Utilities ========
function getTransactions() {
  return JSON.parse(localStorage.getItem("transactions")) || [];
}

function saveTransactions(txns) {
  localStorage.setItem("transactions", JSON.stringify(txns));
  localStorage.setItem("lastUpdated", Date.now());
}

// ======== Balance and Summary ========
function updateBalanceUI() {
  const txns = getTransactions();
  const income = txns.filter(t => t.type === "income").reduce((a, b) => a + b.amount, 0);
  const expense = txns.filter(t => t.type === "expense").reduce((a, b) => a + b.amount, 0);
  const balance = income - expense;

  if (document.getElementById("income")) document.getElementById("income").textContent = `₹${income.toFixed(2)}`;
  if (document.getElementById("expense")) document.getElementById("expense").textContent = `₹${expense.toFixed(2)}`;
  if (document.getElementById("balance")) document.getElementById("balance").textContent = `₹${balance.toFixed(2)}`;
}

// ======== Date Utilities ========
function getTodayDate() {
  return new Date().toISOString().split("T")[0];
}

function getStartOfWeek(dateStr) {
  const d = new Date(dateStr);
  const day = d.getDay();
  const diff = d.getDate() - day;
  return new Date(d.setDate(diff));
}

function getEndOfWeek(dateStr) {
  const start = getStartOfWeek(dateStr);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return end;
}

function getStartOfMonth(dateStr) {
  const d = new Date(dateStr);
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function getEndOfMonth(dateStr) {
  const d = new Date(dateStr);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

function isDateInRange(checkDate, startDate, endDate) {
  const check = new Date(checkDate);
  return check >= startDate && check <= endDate;
}

function filterTransactionsByView(transactions, viewType, selectedDate) {
  if (!transactions || !transactions.length) return [];
  if (viewType === "all") return transactions;

  const filterDate = selectedDate || getTodayDate();
  
  if (viewType === "day") {
    return transactions.filter(t => t.date === filterDate);
  }
  
  if (viewType === "week") {
    const startWeek = getStartOfWeek(filterDate);
    const endWeek = getEndOfWeek(filterDate);
    return transactions.filter(t => isDateInRange(t.date, startWeek, endWeek));
  }
  
  if (viewType === "month") {
    const startMonth = getStartOfMonth(filterDate);
    const endMonth = getEndOfMonth(filterDate);
    return transactions.filter(t => isDateInRange(t.date, startMonth, endMonth));
  }
  
  return transactions;
}

// ======== Main Tracker Page ========
if (document.body.classList.contains("dashboard")) {
  const list = document.getElementById("list");
  const addBtn = document.getElementById("add");
  const addRecurringBtn = document.getElementById("addRecurringNow");
  const viewFilter = document.getElementById("viewFilter");
  const selectedDateInput = document.getElementById("selectedDate");
  const todayBtn = document.getElementById("todayBtn");
  const refreshBtn = document.getElementById("refreshBtn");
  const txDateInput = document.getElementById("txDate");

  // Set default date
  txDateInput.value = getTodayDate();
  selectedDateInput.value = getTodayDate();

  let currentView = "month";
  let currentSelectedDate = getTodayDate();

  function renderTransactions() {
    list.innerHTML = "";
    const allTransactions = getTransactions();
    const filtered = filterTransactionsByView(allTransactions, currentView, currentSelectedDate);
    
    if (!filtered.length) {
      list.innerHTML = "<li style='text-align:center;color:#888;'>No transactions found for this period</li>";
      updateBalanceUI();
      return;
    }

    // Sort by date (newest first)
    const sorted = filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    sorted.forEach((t, i) => {
      const li = document.createElement("li");
      li.className = t.type;
      li.innerHTML = `
        <div>
          <span style="font-weight:600;">${t.desc}</span>
          ${t.category ? `<span style="color:#888;font-size:0.9rem;"> (${t.category})</span>` : ''}
        </div>
        <div style="text-align:right;">
          <div style="font-size:1.1rem;font-weight:700;">₹${t.amount.toFixed(2)}</div>
          <div style="font-size:0.85rem;color:#888;">${t.date}</div>
        </div>
        <button onclick="deleteTxn(${i})" style="margin-left:10px;background:#ff1744;border:none;padding:6px 12px;border-radius:6px;color:white;cursor:pointer;">❌</button>
      `;
      list.appendChild(li);
    });
    
    updateBalanceUI();
  }

  function getTransactionIndex(txn) {
    return getTransactions().findIndex(t => 
      t.desc === txn.desc && 
      t.amount === txn.amount && 
      t.date === txn.date && 
      t.type === txn.type
    );
  }

  window.deleteTxn = (i) => {
    const allTransactions = getTransactions();
    const filtered = filterTransactionsByView(allTransactions, currentView, currentSelectedDate);
    const sorted = filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (i >= 0 && i < sorted.length) {
      const txnToDelete = sorted[i];
      const actualIndex = getTransactionIndex(txnToDelete);
      if (actualIndex !== -1) {
        allTransactions.splice(actualIndex, 1);
        saveTransactions(allTransactions);
        renderTransactions();
        renderDueList();
      }
    }
  };

  function renderDueList() {
    const dueList = document.getElementById("dueList");
    dueList.innerHTML = "";
    
    const txns = getTransactions();
    const currentMonth = getTodayDate().substring(0, 7); // YYYY-MM
    const recurringTxns = txns.filter(t => 
      t.recurring && 
      t.nextDue && 
      t.nextDue.substring(0, 7) === currentMonth &&
      t.type === "expense"
    );

    if (!recurringTxns.length) {
      dueList.innerHTML = "<li style='text-align:center;color:#888;'>No recurring expenses due this month</li>";
      return;
    }

    recurringTxns.forEach(t => {
      const li = document.createElement("li");
      li.innerHTML = `
        <div>
          <strong style="color:#ffd6a5;">${t.desc}</strong>
          ${t.category ? `<span class="tag">${t.category}</span>` : ''}
        </div>
        <div style="text-align:right;">
          <div style="color:#ff6b6b;font-weight:700;">₹${t.amount.toFixed(2)}</div>
          <div style="font-size:0.85rem;color:#888;">Due: ${t.nextDue}</div>
        </div>
      `;
      dueList.appendChild(li);
    });
  }

  addBtn.addEventListener("click", () => {
    const desc = document.getElementById("desc").value.trim();
    const amount = parseFloat(document.getElementById("amount").value);
    const type = document.getElementById("type").value;
    const date = document.getElementById("txDate").value || getTodayDate();
    const category = document.getElementById("category").value.trim();
    const recurring = document.getElementById("recurring").checked;
    const nextDue = document.getElementById("nextDue").value;
    const notes = document.getElementById("notes").value.trim();

    if (!desc || isNaN(amount)) {
      alert("Please fill description and amount.");
      return;
    }

    const txns = getTransactions();
    const newTxn = { 
      desc, 
      amount, 
      type, 
      date, 
      category: category || "General",
      recurring: recurring || false,
      nextDue: nextDue || null,
      notes: notes || "",
      id: Date.now()
    };
    
    txns.push(newTxn);
    saveTransactions(txns);
    
    // Clear form
    document.getElementById("desc").value = "";
    document.getElementById("amount").value = "";
    document.getElementById("category").value = "";
    document.getElementById("recurring").checked = false;
    document.getElementById("nextDue").value = "";
    document.getElementById("notes").value = "";
    document.getElementById("txDate").value = getTodayDate();
    
    renderTransactions();
    renderDueList();
  });

  addRecurringBtn.addEventListener("click", () => {
    const desc = document.getElementById("desc").value.trim();
    const amount = parseFloat(document.getElementById("amount").value);
    const type = document.getElementById("type").value;
    const date = document.getElementById("txDate").value || getTodayDate();
    const category = document.getElementById("category").value.trim();
    const notes = document.getElementById("notes").value.trim();

    if (!desc || isNaN(amount)) {
      alert("Please fill description and amount.");
      return;
    }

    const txns = getTransactions();
    const newTxn = { 
      desc, 
      amount, 
      type, 
      date, 
      category: category || "General",
      recurring: true,
      nextDue: date,
      notes: notes || "",
      id: Date.now()
    };
    
    txns.push(newTxn);
    saveTransactions(txns);
    
    // Clear form
    document.getElementById("desc").value = "";
    document.getElementById("amount").value = "";
    document.getElementById("category").value = "";
    document.getElementById("recurring").checked = false;
    document.getElementById("nextDue").value = "";
    document.getElementById("notes").value = "";
    document.getElementById("txDate").value = getTodayDate();
    
    renderTransactions();
    renderDueList();
  });

  viewFilter.addEventListener("change", (e) => {
    currentView = e.target.value;
    renderTransactions();
  });

  selectedDateInput.addEventListener("change", (e) => {
    currentSelectedDate = e.target.value;
    renderTransactions();
  });

  todayBtn.addEventListener("click", () => {
    currentSelectedDate = getTodayDate();
    selectedDateInput.value = getTodayDate();
    renderTransactions();
  });

  refreshBtn.addEventListener("click", () => {
    renderTransactions();
    renderDueList();
  });

  // Initialize
  renderTransactions();
  renderDueList();
  
  // Check recurring checkbox for nextDue field visibility
  document.getElementById("recurring").addEventListener("change", function() {
    document.getElementById("nextDue").style.display = this.checked ? "inline" : "none";
  });
  document.getElementById("nextDue").style.display = "none"; // Hide by default
}

// ======== Charts Page ========
if (window.location.pathname.includes("charts.html")) {
  const filter = document.getElementById("chartFilter");
  const trendCtx = document.getElementById("trendChart");
  const breakdownCtx = document.getElementById("breakdownChart");

  function renderCharts(viewType = "month") {
    const transactions = getTransactions();

    if (!transactions.length) {
      trendCtx.parentElement.innerHTML = "<p style='color:#888;text-align:center;'>No data available</p>";
      breakdownCtx.parentElement.innerHTML = "<p style='color:#888;text-align:center;'>No data available</p>";
      return;
    }

    const filtered = filterTransactionsByView(transactions, viewType, getTodayDate());

    if (!filtered.length) {
      trendCtx.parentElement.innerHTML = "<p style='color:#888;text-align:center;'>No data for selected period</p>";
      breakdownCtx.parentElement.innerHTML = "<p style='color:#888;text-align:center;'>No data for selected period</p>";
      return;
    }

    // Trend Chart
    const dateMap = {};
    filtered.forEach(t => {
      if (!dateMap[t.date]) dateMap[t.date] = { income: 0, expense: 0 };
      dateMap[t.date][t.type] += t.amount;
    });

    const labels = Object.keys(dateMap).sort();
    const incomeData = labels.map(d => dateMap[d].income);
    const expenseData = labels.map(d => dateMap[d].expense);

    if (window.trendChartInstance) window.trendChartInstance.destroy();
    window.trendChartInstance = new Chart(trendCtx, {
      type: "line",
      data: {
        labels,
        datasets: [
          { label: "Income", data: incomeData, borderColor: "#00e676", backgroundColor: "rgba(0,230,118,0.1)", borderWidth: 2, tension: 0.3, fill: true },
          { label: "Expense", data: expenseData, borderColor: "#ff1744", backgroundColor: "rgba(255,23,68,0.1)", borderWidth: 2, tension: 0.3, fill: true }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { 
          x: { ticks: { color: "#0f0" }, grid: { color: "rgba(0,255,0,0.1)" } },
          y: { ticks: { color: "#0f0" }, grid: { color: "rgba(0,255,0,0.1)" } }
        },
        plugins: { legend: { labels: { color: "#0f0" } } }
      }
    });

    // Breakdown Gauge (semi-doughnut showing Expense% of Total)
    const incomeSum = filtered.filter(t => t.type === "income").reduce((a,b) => a + b.amount, 0);
    const expenseSum = filtered.filter(t => t.type === "expense").reduce((a,b) => a + b.amount, 0);

    const total = incomeSum + expenseSum;
    const percent = total > 0 ? Math.round((expenseSum / total) * 100) : 0;

    const centerText = {
      id: 'centerText',
      afterDraw(chart) {
        const meta = chart.getDatasetMeta(0);
        if (!meta.data || !meta.data.length) return;
        const {ctx} = chart;
        const arc = meta.data[0];
        const x = arc.x;
        const y = arc.y;
        ctx.save();
        ctx.fillStyle = '#e8e8e8';
        ctx.font = '700 24px Poppins, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${percent}%`, x, y);
        ctx.restore();
      }
    };

    if (window.breakdownChartInstance) window.breakdownChartInstance.destroy();
    window.breakdownChartInstance = new Chart(breakdownCtx, {
      type: "doughnut",
      data: {
        labels: ["Expense", "Remaining"],
        datasets: [{
          data: [expenseSum, Math.max(total - expenseSum, 0)],
          backgroundColor: ["#2a2140", "#2b2b2b"],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        rotation: -90,
        circumference: 180,
        plugins: { 
          legend: { display: false }
        }
      },
      plugins: [centerText]
    });
  }

  renderCharts();
  filter.addEventListener("change", e => renderCharts(e.target.value));
}
