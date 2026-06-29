
let state = {
    transactions: [],
    profile: {
        name: "lorish",
        currency: "USD"
    },
    ui: {
        currentFilter: "all",
        activePage: "dashboard",
        darkMode: false,
        isLoggedIn: true
    }
};

const currencySymbols = {
    USD: "$", EUR: "€", GBP: "£", INR: "₹", JPY: "¥"
};

let flowChartInstance = null;


document.addEventListener("DOMContentLoaded", () => {
    initStorageData();
    applyStateThemes();
    renderPageInterface();
    masterRefresh();
});

function initStorageData() {
    const savedTransactions = localStorage.getItem("fin_transactions");
    state.transactions = savedTransactions ? JSON.parse(savedTransactions) : [];

    const savedProfile = localStorage.getItem("fin_profile");
    if (savedProfile) state.profile = JSON.parse(savedProfile);

    const savedDarkMode = localStorage.getItem("fin_dark_mode");
    if (savedDarkMode) state.ui.darkMode = JSON.parse(savedDarkMode);

    const savedSession = localStorage.getItem("fin_session_active");
    state.ui.isLoggedIn = savedSession ? JSON.parse(savedSession) : true;
}

function applyStateThemes() {
    if (state.ui.darkMode) {
        document.body.classList.add("dark");
    } else {
        document.body.classList.remove("dark");
    }
    
    document.getElementById("settingsName").value = state.profile.name;
    document.getElementById("settingsCurrency").value = state.profile.currency;
    document.getElementById("settingsDarkMode").checked = state.ui.darkMode;
    
    document.getElementById("headerUserName").innerText = state.profile.name;
}


function switchTab(tabId) {
    state.ui.activePage = tabId;
    
    const dashPage = document.getElementById("dashboardPage");
    const setPage = document.getElementById("settingsPage");
    const menuDash = document.getElementById("menuDash");
    const menuSettings = document.getElementById("menuSettings");

    if (tabId === "dashboard") {
        dashPage.classList.remove("hidden");
        setPage.classList.add("hidden");
        menuDash.classList.add("active");
        menuSettings.classList.remove("active");
        masterRefresh();
    } else {
        dashPage.classList.add("hidden");
        setPage.classList.remove("hidden");
        menuDash.classList.remove("active");
        menuSettings.classList.add("active");
    }
}


function masterRefresh() {
    updateSummaryCards();
    renderTransactionTable();
    renderCashFlowChart();
}

function formatValue(amount) {
    const symbol = currencySymbols[state.profile.currency] || "$";
    return `${symbol}${parseFloat(amount).toFixed(2)}`;
}

function updateSummaryCards() {
    let incomeTotal = 0;
    let expenseTotal = 0;

    state.transactions.forEach(tx => {
        const amt = parseFloat(tx.amount) || 0;
        if (tx.type === "income") incomeTotal += amt;
        else expenseTotal += amt;
    });

    const netBalance = incomeTotal - expenseTotal;

    document.getElementById("cardBalanceText").innerText = formatValue(netBalance);
    document.getElementById("cardIncomeText").innerText = formatValue(incomeTotal);
    document.getElementById("cardExpenseText").innerText = formatValue(expenseTotal);
    document.getElementById("cardCountText").innerText = state.transactions.length;
}

function setFilter(filterType) {
    state.ui.currentFilter = filterType;
    
    document.getElementById("filterAll").classList.remove("active");
    document.getElementById("filterIncome").classList.remove("active");
    document.getElementById("filterExpense").classList.remove("active");

    if (filterType === 'all') document.getElementById("filterAll").classList.add("active");
    if (filterType === 'income') document.getElementById("filterIncome").classList.add("active");
    if (filterType === 'expense') document.getElementById("filterExpense").classList.add("active");

    renderTransactionTable();
}

function renderTransactionTable() {
    const tbody = document.getElementById("transactionTableBody");
    tbody.innerHTML = "";

    const filtered = state.transactions.filter(tx => {
        if (state.ui.currentFilter === "income") return tx.type === "income";
        if (state.ui.currentFilter === "expense") return tx.type === "expense";
        return true;
    });

    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #9ca3af;">No recent financial activities logged.</td></tr>`;
        return;
    }

    filtered.forEach(tx => {
        const tr = document.createElement("tr");
        const isIncome = tx.type === "income";
        
        tr.innerHTML = `
            <td>${formatDateString(tx.date)}</td>
            <td>${escapeHTML(tx.description)}</td>
            <td><span class="badge-cat">${escapeHTML(tx.category)}</span></td>
            <td class="${isIncome ? 'tx-income-row' : 'tx-expense-row'}">
                ${isIncome ? '+' : '-'}${formatValue(tx.amount)}
            </td>
            <td style="text-align: right;">
                <button class="btn-row-del" onclick="deleteTransaction('${tx.id}')">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}


function handleFormSubmit(e) {
    e.preventDefault();
    
    const typeElement = document.querySelector('input[name="txType"]:checked');
    const descElement = document.getElementById("txDescription");
    const amountElement = document.getElementById("txAmount");
    const dateElement = document.getElementById("txDate");
    const categoryElement = document.getElementById("txCategory");

    const newTx = {
        id: "tx_" + Date.now(),
        type: typeElement.value,
        description: descElement.value.trim(),
        amount: parseFloat(amountElement.value),
        date: dateElement.value,
        category: categoryElement.value
    };

    state.transactions.push(newTx);
    localStorage.setItem("fin_transactions", JSON.stringify(state.transactions));

    e.target.reset();
    closeModal();
    masterRefresh();
}

function deleteTransaction(id) {
    state.transactions = state.transactions.filter(tx => tx.id !== id);
    localStorage.setItem("fin_transactions", JSON.stringify(state.transactions));
    masterRefresh();
}


function saveSettings() {
    const nameVal = document.getElementById("settingsName").value.trim();
    const currVal = document.getElementById("settingsCurrency").value;

    if (!nameVal) return;
    state.profile.name = nameVal;
    state.profile.currency = currVal;

    localStorage.setItem("fin_profile", JSON.stringify(state.profile));
    applyStateThemes();
    masterRefresh();
    alert("Enterprise user configurations synced.");
}

function toggleDarkMode() {
    const isChecked = document.getElementById("settingsDarkMode").checked;
    state.ui.darkMode = isChecked;
    localStorage.setItem("fin_dark_mode", JSON.stringify(isChecked));
    applyStateThemes();
    masterRefresh();
}

function resetAllData() {
    if (confirm("Reset layout workspace and wipe all ledger data elements?")) {
        localStorage.clear();
        state.transactions = [];
        state.profile = { name: "lorish", currency: "USD" };
        state.ui.darkMode = false;
        applyStateThemes();
        masterRefresh();
    }
}


function openModal() {
    document.getElementById("txDate").value = new Date().toISOString().split('T')[0];
    document.getElementById("transactionModal").classList.remove("hidden");
}

function closeModal() {
    document.getElementById("transactionModal").classList.add("hidden");
}

function handleOutsideClick(e) {
    if (e.target.id === "transactionModal") closeModal();
}

// Dynamic Analytics Visualization Engine
function renderCashFlowChart() {
    const ctx = document.getElementById("cashFlowChart").getContext("2d");
    if (flowChartInstance) flowChartInstance.destroy();

    const dataMap = {};
    state.transactions.forEach(tx => {
        if (!dataMap[tx.date]) dataMap[tx.date] = { income: 0, expense: 0 };
        dataMap[tx.date][tx.type] += parseFloat(tx.amount) || 0;
    });

    const sortedDates = Object.keys(dataMap).sort((a, b) => new Date(a) - new Date(b)).slice(-7);
    const incomeDataset = [];
    const expenseDataset = [];
    const labels = sortedDates.map(d => formatDateString(d));

    sortedDates.forEach(date => {
        incomeDataset.push(dataMap[date].income);
        expenseDataset.push(dataMap[date].expense);
    });

    const isDark = document.body.classList.contains("dark");
    const textColor = isDark ? "#cbd5e1" : "#4b5563";
    const gridColor = isDark ? "#334155" : "#e5e7eb";

    flowChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels.length ? labels : ["Income vs Expenses"],
            datasets: [
                { label: 'Income', data: incomeDataset.length ? incomeDataset : [0], backgroundColor: '#10b981', borderRadius: 4 },
                { label: 'Expenses', data: expenseDataset.length ? expenseDataset : [0], backgroundColor: '#ef4444', borderRadius: 4 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: textColor } } },
            scales: {
                x: { grid: { color: gridColor }, ticks: { color: textColor } },
                y: { grid: { color: gridColor }, ticks: { color: textColor }, beginAtZero: true }
            }
        }
    });
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
}

function formatDateString(rawDateStr) {
    if (!rawDateStr) return "";
    const parts = rawDateStr.split('-');
    if(parts.length !== 3) return rawDateStr;
    return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}



function showAuthPage(pageName) {
    var loginPage = document.getElementById("loginFullscreenPage");
    var registerPage = document.getElementById("registerFullscreenPage");

    if (pageName === 'login') {
        registerPage.style.display = "none";
        loginPage.style.display = "flex";
    } else if (pageName === 'register') {
        loginPage.style.display = "none";
        registerPage.style.display = "flex";
    }
}


function handleRegisterSave(e) {
    e.preventDefault();
    
    var userIn = document.getElementById("registerUser").value.trim();
    var passIn = document.getElementById("registerPass").value;

    if (userIn === "" || passIn === "") {
        alert("Please fill out all fields");
        return;
    }

    var existingUsers = localStorage.getItem("allUsersList");
    var usersArray = [];
    
    if (existingUsers) {
        usersArray = JSON.parse(existingUsers);
    }

   
    for (var i = 0; i < usersArray.length; i++) {
        if (usersArray[i].username === userIn) {
            alert("This username is already taken!");
            return;
        }
    }

    usersArray.push({
        username: userIn,
        password: passIn
    });

    localStorage.setItem("allUsersList", JSON.stringify(usersArray));
    document.getElementById("registerForm").reset();

    alert("You have registered and you can login now. Click the login link.");
}


function handleLoginValidation(e) {
    e.preventDefault();

    var userBox = document.getElementById("loginUser").value.trim();
    var passBox = document.getElementById("loginPass").value;

    var existingUsers = localStorage.getItem("allUsersList");
    var usersArray = [];
    
    if (existingUsers) {
        usersArray = JSON.parse(existingUsers);
    }

    var matchFound = false;

    for (var i = 0; i < usersArray.length; i++) {
        if (usersArray[i].username === userBox && usersArray[i].password === passBox) {
            matchFound = true;
            break;
        }
    }

    if (matchFound) {
        localStorage.setItem("isUserLoggedIn", "true");
        localStorage.setItem("currentUserSessionName", userBox);
        
       
        state.profile.name = userBox;
        localStorage.setItem("fin_profile", JSON.stringify(state.profile));
        
        document.getElementById("loginForm").reset();
        renderPageInterface();
    } else {
        alert("Username or password is incorrect");
    }
}


function renderPageInterface() {
    var loginPage = document.getElementById("loginFullscreenPage");
    var registerPage = document.getElementById("registerFullscreenPage");
    var financeApp = document.querySelector(".app-container");

    var status = localStorage.getItem("isUserLoggedIn");
    var currentUsername = localStorage.getItem("currentUserSessionName");

    if (status === "true") {
        loginPage.style.display = "none";
        registerPage.style.display = "none";
        if (financeApp) financeApp.classList.remove("hidden");
        
        if (currentUsername) {
            state.profile.name = currentUsername;
        }

       
        var navbarTarget = document.getElementById("headerUserName");
        if (navbarTarget && currentUsername) {
            navbarTarget.innerText = currentUsername;
        }

        
        applyStateThemes();
        masterRefresh();
    } else {
        if (financeApp) financeApp.classList.add("hidden");
        registerPage.style.display = "none";
        loginPage.style.display = "flex";
    }
}

function checkSession() {
    var status = localStorage.getItem("isUserLoggedIn");
    var currentUsername = localStorage.getItem("currentUserSessionName");
    
    if (status === "true" && currentUsername) {
        state.profile.name = currentUsername;
    } else {
        localStorage.setItem("isUserLoggedIn", "false");
    }
    renderPageInterface();
}

function toggleAuth() {
    localStorage.setItem("isUserLoggedIn", "false");
    localStorage.removeItem("currentUserSessionName");
    renderPageInterface();
}