// SpendSmart - Student Expense Tracker
// 1. Select HTML elements
const $ = id => document.getElementById(id);
const transactionForm = $("transactionForm");
const transactionType = $("transactionType");
const description = $("description");
const amount = $("amount");
const category = $("category");
const transactionDate = $("transactionDate");
const paymentMethod = $("paymentMethod");
const notes = $("notes");
const transactionList = $("transactionList");
const emptyState = $("emptyState");
const searchInput = $("searchInput");
const typeFilter = $("typeFilter");
const categoryFilter = $("categoryFilter");
const sortFilter = $("sortFilter");
const budgetForm = $("budgetForm");
const budgetInput = $("budgetInput");
const formTitle = $("formTitle");
const submitBtn = $("submitBtn");
const cancelBtn = $("cancelBtn");
const themeBtn = $("themeBtn");
const exportBtn = $("exportBtn");
// 2. Application variables
let transactions = [];
let monthlyBudgets = {};
let editingId = null;
let toastTimer;
const expenseCategories = [
    "Food", "Travel", "Education", "Shopping", "Entertainment",
    "Mobile Recharge", "Health", "Hostel / Rent", "Other"
];
const incomeCategories = [
    "Pocket Money", "Scholarship", "Part-Time Job",
    "Freelancing", "Gift", "Other"
];
const categoryIcons = {
    "Food": "\u{1F354}", "Travel": "\u{1F68C}",
    "Education": "\u{1F4DA}", "Shopping": "\u{1F6CD}\uFE0F",
    "Entertainment": "\u{1F3AC}", "Mobile Recharge": "\u{1F4F1}",
    "Health": "\u271A", "Hostel / Rent": "\u{1F3E0}",
    "Pocket Money": "\u{1F4B0}", "Scholarship": "\u{1F393}",
    "Part-Time Job": "\u{1F4BC}", "Freelancing": "\u{1F4BB}",
    "Gift": "\u{1F381}", "Other": "\u20B9"
};
const chartColors = [
    "#0d9488", "#3b82f6", "#f59e0b", "#8b5cf6", "#ec4899",
    "#ef4444", "#06b6d4", "#84cc16", "#64748b"
];
// 3. Load saved data
function loadData() {
    try {
        const savedTransactions = JSON.parse(
            localStorage.getItem("spendsmart_transactions")
        );
        const savedBudgets = JSON.parse(
            localStorage.getItem("spendsmart_budgets")
        );
        if (Array.isArray(savedTransactions)) {
            transactions = savedTransactions;
        }
        if (savedBudgets && typeof savedBudgets === "object" &&
            !Array.isArray(savedBudgets)) {
            monthlyBudgets = savedBudgets;
        }
    } catch (error) {
        console.error("Unable to load saved data:", error);
    }
}
loadData();
// 4. Save data
function saveData() {
    try {
        localStorage.setItem("spendsmart_transactions",
            JSON.stringify(transactions));
        localStorage.setItem("spendsmart_budgets",
            JSON.stringify(monthlyBudgets));
        return true;
    } catch (error) {
        showToast("Unable to save data permanently!", true);
        return false;
    }
}
// 5. Date and currency helpers
function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}
function getCurrentMonth() {
    return getToday().slice(0, 7);
}
function displayDate() {
    const today = new Date();
    $("currentDate").textContent = today.toLocaleDateString("en-IN", {
        weekday: "long", day: "numeric", month: "short", year: "numeric"
    });
    $("budgetMonth").textContent = today.toLocaleDateString("en-IN", {
        month: "long", year: "numeric"
    });
}
function formatDate(date) {
    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
        day: "numeric", month: "short", year: "numeric"
    });
}
// Amounts are stored as integer paise.
function formatMoney(paise) {
    return (paise / 100).toLocaleString("en-IN", {
        style: "currency", currency: "INR",
        minimumFractionDigits: 0, maximumFractionDigits: 2
    });
}
// 6. Category options
function updateCategories() {
    category.innerHTML = "";
    const categories = transactionType.value === "Income"
        ? incomeCategories : expenseCategories;
    categories.forEach(function (item) {
        const option = document.createElement("option");
        option.value = item;
        option.textContent = item;
        category.appendChild(option);
    });
}
function updateCategoryFilter() {
    const allCategories = [...new Set([
        ...expenseCategories, ...incomeCategories
    ])];
    allCategories.forEach(function (item) {
        const option = document.createElement("option");
        option.value = item;
        option.textContent = item;
        categoryFilter.appendChild(option);
    });
}
transactionType.addEventListener("change", updateCategories);
// 7. Add or update a transaction
transactionForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const name = description.value.trim();
    const value = Number(amount.value);
    const amountInPaise = Math.round(value * 100);
    if (!name || !Number.isFinite(value) ||
        !Number.isSafeInteger(amountInPaise) || amountInPaise <= 0 ||
        !transactionDate.value) {
        showToast("Please enter valid transaction details!", true);
        return;
    }
    if (transactionDate.value > getToday()) {
        showToast("Transaction date cannot be in the future!", true);
        return;
    }
    const transactionData = {
        type: transactionType.value,
        description: name,
        amount: amountInPaise,
        category: category.value,
        date: transactionDate.value,
        payment: paymentMethod.value,
        notes: notes.value.trim()
    };
    let message;
    if (editingId !== null) {
        transactions = transactions.map(function (item) {
            if (item.id === editingId) {
                return { ...item, ...transactionData };
            }
            return item;
        });
        message = "Transaction updated successfully!";
    } else {
        const newTransaction = {
            id: Date.now().toString() + Math.random().toString(36).slice(2, 8),
            ...transactionData,
            createdAt: Date.now()
        };
        transactions.unshift(newTransaction);
        message = "Transaction added successfully!";
    }
    const saved = saveData();
    resetForm();
    renderAll();
    if (saved) showToast(message);
});
// 8. Dashboard calculations
function updateDashboard() {
    const income = transactions.filter(item => item.type === "Income")
        .reduce((total, item) => total + item.amount, 0);
    const expenses = transactions.filter(item => item.type === "Expense")
        .reduce((total, item) => total + item.amount, 0);
    const balance = income - expenses;
    const savings = income > 0 ? Math.round((balance / income) * 100) : 0;
    $("totalIncome").textContent = formatMoney(income);
    $("totalExpense").textContent = formatMoney(expenses);
    $("totalBalance").textContent = formatMoney(balance);
    $("savingsRate").textContent = income > 0 ? savings + "%" : "\u2014";
}
// 9. Set monthly budget (corrected: reset input after save)
budgetForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const budget = Math.round(Number(budgetInput.value) * 100);
    if (!Number.isSafeInteger(budget) || budget <= 0) {
        showToast("Please enter a valid budget!", true);
        return;
    }
    monthlyBudgets[getCurrentMonth()] = budget;
    const saved = saveData();
    updateBudget();
    if (saved) {
        budgetForm.reset();
        showToast("Monthly budget saved successfully!");
    }
});
// 10. Monthly budget tracking
function updateBudget() {
    const month = getCurrentMonth();
    const budget = monthlyBudgets[month] || 0;
    const monthlyExpense = transactions.filter(function (item) {
        return item.type === "Expense" && item.date.startsWith(month);
    }).reduce((total, item) => total + item.amount, 0);
    const remaining = budget - monthlyExpense;
    const percentage = budget > 0 ? (monthlyExpense / budget) * 100 : 0;
    $("monthlySpent").textContent = formatMoney(monthlyExpense);
    $("budgetLimit").textContent = formatMoney(budget);
    $("budgetPercent").textContent = Math.round(percentage) + "% used";
    $("budgetRemaining").textContent = budget === 0 ? "No budget set"
        : remaining < 0 ? formatMoney(Math.abs(remaining)) + " exceeded"
            : formatMoney(remaining) + " remaining";
    const progress = $("budgetProgress");
    progress.style.width = Math.min(percentage, 100) + "%";
    const message = $("budgetMessage");
    message.className = "budget-message";
    if (budget === 0) {
        message.textContent = "Set your monthly budget to get started.";
        progress.style.background = "#0d9488";
    } else if (percentage > 100) {
        message.textContent =
            "Warning! You have exceeded your monthly budget.";
        message.classList.add("danger");
        progress.style.background = "#ef4444";
    } else if (percentage >= 80) {
        message.textContent =
            "Be careful! You have used 80% or more of your budget.";
        message.classList.add("warning");
        progress.style.background = "#f59e0b";
    } else {
        message.textContent = "Great! Your spending is within the budget.";
        progress.style.background = "#0d9488";
    }
}
// 11. Expense donut chart
function updateChart() {
    const expenseData = transactions.filter(item => item.type === "Expense");
    const total = expenseData.reduce((sum, item) => sum + item.amount, 0);
    $("chartTotal").textContent = formatMoney(total);
    const chart = $("expenseChart");
    const legend = $("chartLegend");
    legend.innerHTML = "";
    if (total === 0) {
        chart.style.background = "var(--border)";
        const message = document.createElement("p");
        message.textContent = "No expense data available.";
        message.className = "subtitle";
        legend.appendChild(message);
        return;
    }
    const grouped = {};
    expenseData.forEach(function (item) {
        grouped[item.category] = (grouped[item.category] || 0) + item.amount;
    });
    let start = 0;
    const segments = [];
    Object.entries(grouped).forEach(function ([name, value], index) {
        const percentage = (value / total) * 100;
        const end = start + percentage;
        const color = chartColors[index % chartColors.length];
        segments.push(`${color} ${start}% ${end}%`);
        start = end;
        const legendItem = document.createElement("div");
        legendItem.className = "legend-item";
        const dot = document.createElement("span");
        dot.className = "legend-dot";
        dot.style.background = color;
        const label = document.createElement("span");
        label.className = "legend-name";
        label.textContent = name;
        const amountLabel = document.createElement("span");
        amountLabel.className = "legend-value";
        amountLabel.textContent = formatMoney(value);
        legendItem.append(dot, label, amountLabel);
        legend.appendChild(legendItem);
    });
    chart.style.background = `conic-gradient(${segments.join(", ")})`;
}
// 12. Search, filter and sort
function getFilteredTransactions() {
    const search = searchInput.value.toLowerCase().trim();
    const filtered = transactions.filter(function (item) {
        const matchesSearch =
            item.description.toLowerCase().includes(search) ||
            item.category.toLowerCase().includes(search) ||
            item.payment.toLowerCase().includes(search) ||
            item.notes.toLowerCase().includes(search);
        const matchesType = typeFilter.value === "All" ||
            item.type === typeFilter.value;
        const matchesCategory = categoryFilter.value === "All" ||
            item.category === categoryFilter.value;
        return matchesSearch && matchesType && matchesCategory;
    });
    if (sortFilter.value === "Newest") {
        filtered.sort((a, b) => b.date.localeCompare(a.date) ||
            b.createdAt - a.createdAt);
    }
    if (sortFilter.value === "Oldest") {
        filtered.sort((a, b) => a.date.localeCompare(b.date) ||
            a.createdAt - b.createdAt);
    }
    if (sortFilter.value === "Highest") {
        filtered.sort((a, b) => b.amount - a.amount);
    }
    if (sortFilter.value === "Lowest") {
        filtered.sort((a, b) => a.amount - b.amount);
    }
    return filtered;
}
// 13. Display transaction cards
function renderTransactions() {
    transactionList.innerHTML = "";
    const filtered = getFilteredTransactions();
    $("transactionCount").textContent = `${filtered.length} Transactions`;
    emptyState.classList.toggle("hidden", filtered.length > 0);
    filtered.forEach(function (item) {
        const transaction = document.createElement("div");
        transaction.className = "transaction-item";
        transaction.innerHTML = `
<div class="transaction-icon"></div>
<div class="transaction-content">
<h3 class="transaction-title"></h3>
<div class="transaction-meta">
<span class="category-tag"></span>
<span class="date-label"></span>
<span class="payment-label"></span>
</div>
<p class="transaction-note"></p>
<div class="transaction-actions">
<button class="edit-btn">Edit</button>
<button class="delete-btn">Delete</button>
</div>
</div>
<div class="transaction-amount"></div>
`;
        // Use textContent for user-entered data.
        transaction.querySelector(".transaction-icon").textContent =
            categoryIcons[item.category] || "\u20B9";
        transaction.querySelector(".transaction-title").textContent =
            item.description;
        transaction.querySelector(".category-tag").textContent = item.category;
        transaction.querySelector(".date-label").textContent = formatDate(item.date);
        transaction.querySelector(".payment-label").textContent = item.payment;
        const noteElement = transaction.querySelector(".transaction-note");
        noteElement.textContent = item.notes;
        if (!item.notes) noteElement.classList.add("hidden");
        const amountElement = transaction.querySelector(".transaction-amount");
        if (item.type === "Income") {
            amountElement.textContent = "+" + formatMoney(item.amount);
            amountElement.classList.add("income-text");
        } else {
            amountElement.textContent = "\u2212" + formatMoney(item.amount);
            amountElement.classList.add("expense-text");
        }
        transaction.querySelector(".edit-btn").addEventListener("click", function () {
            editTransaction(item.id);
        });
        transaction.querySelector(".delete-btn").addEventListener("click", function () {
            deleteTransaction(item.id);
        });
        transactionList.appendChild(transaction);
    });
}
// 14. Edit transaction
function editTransaction(id) {
    const item = transactions.find(transaction => transaction.id === id);
    if (!item) return;
    editingId = item.id;
    transactionType.value = item.type;
    updateCategories();
    description.value = item.description;
    amount.value = (item.amount / 100).toFixed(2);
    category.value = item.category;
    transactionDate.value = item.date;
    paymentMethod.value = item.payment;
    notes.value = item.notes;
    formTitle.textContent = "Edit Transaction";
    submitBtn.textContent = "Update Transaction";
    cancelBtn.classList.remove("hidden");
    window.scrollTo({
        top: Math.max(0, transactionForm.getBoundingClientRect().top +
            window.scrollY - 140),
        behavior: "smooth"
    });
    description.focus({ preventScroll: true });
}
// 15. Delete transaction
function deleteTransaction(id) {
    const confirmed = confirm("Are you sure you want to delete this transaction?");
    if (!confirmed) return;
    transactions = transactions.filter(item => item.id !== id);
    if (editingId === id) resetForm();
    const saved = saveData();
    renderAll();
    if (saved) showToast("Transaction deleted successfully!");
}
// 16. Reset transaction form
function resetForm() {
    transactionForm.reset();
    editingId = null;
    transactionDate.value = getToday();
    transactionDate.max = getToday();
    updateCategories();
    formTitle.textContent = "Add Transaction";
    submitBtn.textContent = "+ Add Transaction";
    cancelBtn.classList.add("hidden");
}
cancelBtn.addEventListener("click", resetForm);
// 17. Search and filter events
searchInput.addEventListener("input", renderTransactions);
typeFilter.addEventListener("change", renderTransactions);
categoryFilter.addEventListener("change", renderTransactions);
sortFilter.addEventListener("change", renderTransactions);
// 18. Export filtered transactions as CSV
function escapeCSV(value) {
    let text = String(value ?? "");
    // Prevent spreadsheet formula injection.
    if (/^[\s]*[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
}
exportBtn.addEventListener("click", function () {
    const filtered = getFilteredTransactions();
    if (filtered.length === 0) {
        showToast("No transactions available to export!", true);
        return;
    }
    const headers = ["Description", "Type", "Amount (INR)",
        "Category", "Date", "Payment Method", "Notes"];
    const rows = filtered.map(function (item) {
        return [item.description, item.type, (item.amount / 100).toFixed(2),
        item.category, item.date, item.payment, item.notes];
    });
    const csv = [headers, ...rows].map(row => row.map(escapeCSV).join(","))
        .join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "SpendSmart_Report_" + getToday() + ".csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast("Transaction report downloaded!");
});
// 19. Dark mode
try {
    const savedTheme = localStorage.getItem("spendsmart_theme");
    if (savedTheme === "dark") {
        document.body.classList.add("dark");
        themeBtn.textContent = "\u2600 Light Mode";
    }
} catch (error) {
    console.error("Unable to load theme:", error);
}
themeBtn.addEventListener("click", function () {
    document.body.classList.toggle("dark");
    const isDark = document.body.classList.contains("dark");
    themeBtn.textContent = isDark ? "\u2600 Light Mode" : "\u263E Dark Mode";
    try {
        localStorage.setItem("spendsmart_theme", isDark ? "dark" : "light");
    } catch (error) {
        console.error("Unable to save theme:", error);
    }
});
// 20. Toast notification
function showToast(message, isError = false) {
    const toast = $("toast");
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.style.background = isError ? "#dc2626" : "#087f70";
    toast.classList.add("show");
    toastTimer = setTimeout(function () {
        toast.classList.remove("show");
    }, 2500);
}
// 21. Render the application
function renderAll() {
    updateDashboard();
    updateBudget();
    updateChart();
    renderTransactions();
}
// 22. Initial application load
displayDate();
updateCategories();
updateCategoryFilter();
transactionDate.value = getToday();
transactionDate.max = getToday();
// Keep the input empty even when a saved budget exists.
budgetInput.value = "";
renderAll();
let lastDate = getToday();
setInterval(function () {
    const today = getToday();
    if (today !== lastDate) {
        lastDate = today;
        displayDate();
        transactionDate.max = today;
        budgetInput.value = "";
        renderAll();
    }
}, 60000);