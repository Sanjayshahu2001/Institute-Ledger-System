// 1. Updated Navigation: Sidebar aur Bottom Nav dono ko sync karta hai
function showSection(id) {
    // Saare sections hide karo
    document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
    
    // Desktop Sidebar ki active class hatao
    document.querySelectorAll('.nav-menu li').forEach(l => l.classList.remove('active'));
    
    // Mobile Bottom Nav ki active class hatao
    document.querySelectorAll('.mobile-nav-item').forEach(m => m.classList.remove('active'));

    // Jo section select kiya hai use dikhao
    const target = document.getElementById(id);
    if(target) target.classList.add('active');
    
    // Sidebar highlight sync
    const sideNav = document.getElementById('nav-' + id);
    if(sideNav) sideNav.classList.add('active');

    // Mobile Bottom Nav highlight sync
    const mobileNav = document.getElementById('m-nav-' + id);
    if(mobileNav) mobileNav.classList.add('active');

    // Title update karo
    document.getElementById('pageTitle').innerText = id.charAt(0).toUpperCase() + id.slice(1);
    
    // Mobile par switch karne ke baad upar scroll ho jaye
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

let myChart;

async function updateDashboard() {
    document.getElementById('loader').style.display = 'flex';
    const month = document.getElementById('monthFilter').value;
    
    const incomeData = await getFromSheet("Income");
    const expenseData = await getFromSheet("Expenses");

    let inTotal = 0, outTotal = 0;
    const reportBody = document.getElementById('reportTableBody');
    reportBody.innerHTML = "";

    // Income Data Processing
    incomeData.forEach(item => {
        if (item.Date && item.Date.startsWith(month)) {
            inTotal += parseFloat(item.Amount);
            // Date formatting: ISO date se ganda T18:30:00 hata diya
            const cleanDate = item.Date.split('T')[0];
            reportBody.innerHTML += `<tr><td>${cleanDate}</td><td>${item.Name}</td><td><span class="badge badge-income">Income</span></td><td>+₹${item.Amount}</td><td><i class="fas fa-check-circle" style="color:var(--success)"></i> Verified</td><td>${item.Mode}</td></tr>`;
        }
    });

    // Expense Data Processing
    expenseData.forEach(item => {
        if (item.Date && item.Date.startsWith(month)) {
            outTotal += parseFloat(item.Amount);
            const cleanDate = item.Date.split('T')[0];
            reportBody.innerHTML += `<tr><td>${cleanDate}</td><td>${item.Description}</td><td><span class="badge badge-expense">${item.Category}</span></td><td>-₹${item.Amount}</td><td><i class="fas fa-clock" style="color:#f59e0b"></i> Paid</td><td>${item.Mode}</td></tr>`;
        }
    });

    document.getElementById('totalIncomeDisplay').innerText = `₹${inTotal.toLocaleString()}`;
    document.getElementById('totalExpenseDisplay').innerText = `₹${outTotal.toLocaleString()}`;
    document.getElementById('netBalanceDisplay').innerText = `₹${(inTotal - outTotal).toLocaleString()}`;

    // AREA LINE CHART (MODERN GRADIENT)
    const ctx = document.getElementById('mainChart').getContext('2d');
    const incomeGrad = ctx.createLinearGradient(0, 0, 0, 400);
    incomeGrad.addColorStop(0, 'rgba(99, 102, 241, 0.3)');
    incomeGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');

    const expenseGrad = ctx.createLinearGradient(0, 0, 0, 400);
    expenseGrad.addColorStop(0, 'rgba(244, 63, 94, 0.3)');
    expenseGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');

    if(myChart) myChart.destroy();
    myChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
            datasets: [
                { label: 'Income', data: [inTotal*0.3, inTotal*0.5, inTotal*0.7, inTotal], borderColor: '#6366f1', backgroundColor: incomeGrad, fill: true, tension: 0.4, borderWidth: 3 },
                { label: 'Expenses', data: [outTotal*0.2, outTotal*0.4, outTotal*0.6, outTotal], borderColor: '#f43f5e', backgroundColor: expenseGrad, fill: true, tension: 0.4, borderWidth: 3 }
            ]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false, // Mobile responsiveness ke liye zaroori hai
            plugins: { 
                legend: { position: 'top', align: 'end' } 
            }, 
            scales: { 
                y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } }, 
                x: { grid: { display: false } } 
            } 
        }
    });

    document.getElementById('loader').style.display = 'none';
}

// Form Handlers
document.getElementById('incomeForm').onsubmit = async (e) => {
    e.preventDefault(); document.getElementById('loader').style.display = 'flex';
    const payload = { type: "Income", values: [document.getElementById('iDate').value, document.getElementById('iName').value, document.getElementById('iCourse').value, document.getElementById('iAmount').value, document.getElementById('iMode').value, document.getElementById('iStaff').value] };
    await postToSheet(payload); alert("Entry Saved!"); e.target.reset(); updateDashboard();
};

document.getElementById('expenseForm').onsubmit = async (e) => {
    e.preventDefault(); document.getElementById('loader').style.display = 'flex';
    const payload = { type: "Expenses", values: [document.getElementById('eDate').value, document.getElementById('eCategory').value, document.getElementById('eDesc').value, document.getElementById('eAmount').value, document.getElementById('eMode').value, document.getElementById('ePaidTo').value] };
    await postToSheet(payload); alert("Expense Logged!"); e.target.reset(); updateDashboard();
};

window.onload = () => {
    document.getElementById('monthFilter').value = new Date().toISOString().slice(0, 7);
    updateDashboard();
};
document.getElementById('monthFilter').onchange = updateDashboard;

function downloadCSV() {
    let csv = "Date,Description,Type,Amount,Status,Mode\n";
    document.querySelectorAll("#reportTableBody tr").forEach(tr => {
        let row = []; tr.querySelectorAll("td").forEach(td => row.push(td.innerText.replace('₹','')));
        csv += row.join(",") + "\n";
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `Audit_Report_${document.getElementById('monthFilter').value}.csv`; a.click();
}

// Sidebar toggle function
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    sidebar.classList.toggle('open');
}

// Option click karne par sidebar apne aap band ho jaye (Mobile ke liye)
function showSection(id) {
    // Purana logic...
    document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-menu li').forEach(l => l.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    document.getElementById('nav-' + id).classList.add('active');
    document.getElementById('pageTitle').innerText = id.charAt(0).toUpperCase() + id.slice(1);

    // Naya logic: Mobile par section click hote hi sidebar band kar do
    const sidebar = document.querySelector('.sidebar');
    if (window.innerWidth <= 768) {
        sidebar.classList.remove('open');
    }
}

// Sidebar ko open/close karne ka function
// Sidebar Toggle Logic
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    sidebar.classList.toggle('open');
}

// Section Switching Logic
function showSection(id) {
    document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-menu li').forEach(l => l.classList.remove('active'));
    
    document.getElementById(id).classList.add('active');
    document.getElementById('nav-' + id).classList.add('active');
    document.getElementById('pageTitle').innerText = id.charAt(0).toUpperCase() + id.slice(1);

    // Mobile par click karte hi sidebar band karo
    const sidebar = document.querySelector('.sidebar');
    if (window.innerWidth <= 768) {
        sidebar.classList.remove('open');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Dashboard Update Logic (Your Original)
// let myChart;
async function updateDashboard() {
    document.getElementById('loader').style.display = 'flex';
    const month = document.getElementById('monthFilter').value;
    
    const incomeData = await getFromSheet("Income");
    const expenseData = await getFromSheet("Expenses");

    let inTotal = 0, outTotal = 0;
    const reportBody = document.getElementById('reportTableBody');
    reportBody.innerHTML = "";

    incomeData.forEach(item => {
        if (item.Date && item.Date.startsWith(month)) {
            inTotal += parseFloat(item.Amount);
            const cleanDate = item.Date.split('T')[0];
            reportBody.innerHTML += `<tr><td>${cleanDate}</td><td>${item.Name}</td><td><span class="badge badge-income">Income</span></td><td>+₹${item.Amount}</td><td>Verified</td><td>${item.Mode}</td></tr>`;
        }
    });

    expenseData.forEach(item => {
        if (item.Date && item.Date.startsWith(month)) {
            outTotal += parseFloat(item.Amount);
            const cleanDate = item.Date.split('T')[0];
            reportBody.innerHTML += `<tr><td>${cleanDate}</td><td>${item.Description}</td><td><span class="badge badge-expense">${item.Category}</span></td><td>-₹${item.Amount}</td><td>Paid</td><td>${item.Mode}</td></tr>`;
        }
    });

    document.getElementById('totalIncomeDisplay').innerText = `₹${inTotal.toLocaleString()}`;
    document.getElementById('totalExpenseDisplay').innerText = `₹${outTotal.toLocaleString()}`;
    document.getElementById('netBalanceDisplay').innerText = `₹${(inTotal - outTotal).toLocaleString()}`;

    renderChart(inTotal, outTotal);
    document.getElementById('loader').style.display = 'none';
}

function renderChart(inTotal, outTotal) {
    const ctx = document.getElementById('mainChart').getContext('2d');
    if(myChart) myChart.destroy();
    myChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['W1', 'W2', 'W3', 'W4'],
            datasets: [
                { label: 'Income', data: [inTotal*0.3, inTotal*0.5, inTotal*0.7, inTotal], borderColor: '#6366f1', tension: 0.4, fill: true, backgroundColor: 'rgba(99,102,241,0.1)' },
                { label: 'Expenses', data: [outTotal*0.2, outTotal*0.4, outTotal*0.6, outTotal], borderColor: '#f43f5e', tension: 0.4 }
            ]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// Initial Load
window.onload = () => {
    document.getElementById('monthFilter').value = new Date().toISOString().slice(0, 7);
    updateDashboard();
};
document.getElementById('monthFilter').onchange = updateDashboard;