// Application State & Storage
let subjects = JSON.parse(localStorage.getItem('multiverse_subjects')) || [];
let currentTheme = localStorage.getItem('multiverse_theme') || 'dark';

// DOM Elements
const form = document.getElementById('subject-form');
const listEl = document.getElementById('subject-list');
const reRollBtn = document.getElementById('btn-re-roll-chaos');
const themeToggleBtn = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const suggestionEl = document.getElementById('ai-suggestion');

// Chart Instance
let radarChart; 
const chartColors = {
    prime: { border: '#3b82f6', bg: 'rgba(59, 130, 246, 0.2)' },
    scholar: { border: '#fbbf24', bg: 'rgba(251, 191, 36, 0.2)' },
    slacker: { border: '#ef4444', bg: 'rgba(239, 68, 68, 0.2)' },
    chaos: { border: '#a855f7', bg: 'rgba(168, 85, 247, 0.2)' }
};

// Initialization Setup
function initApp() {
    // Determine Theme
    document.documentElement.setAttribute('data-theme', currentTheme);
    updateThemeIcon();
    
    // Inject Chart and Populate Lists
    initChart();
    updateUI();
}

window.addEventListener('load', initApp);

// Form and Data Events
form.addEventListener('submit', (e) => {
    e.preventDefault();
    const newSub = {
        id: Date.now(),
        name: document.getElementById('course-name').value.trim(),
        credits: parseInt(document.getElementById('course-credits').value),
        grade: parseInt(document.getElementById('course-grade').value),
        chaosGrade: generateChaosGrade() 
    };
    subjects.push(newSub);
    saveData();
    
    document.getElementById('course-name').value = '';
    document.getElementById('course-name').focus();
    updateUI();
});

reRollBtn.addEventListener('click', () => {
    subjects.forEach(s => s.chaosGrade = generateChaosGrade());
    saveData();
    updateUI();
    const icon = reRollBtn.querySelector('i');
    icon.classList.add('fa-spin-fast');
    setTimeout(() => icon.classList.remove('fa-spin-fast'), 300);
});

// Thematic Toggle Event
themeToggleBtn.addEventListener('click', () => {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', currentTheme);
    localStorage.setItem('multiverse_theme', currentTheme);
    updateThemeIcon();
    
    // Propagate CSS variable changes into the Chart.js canvas framework
    updateChartTheme();
});

function updateThemeIcon() {
    if (currentTheme === 'light') {
        themeIcon.className = 'fa-solid fa-moon'; // Moon indicates clicking will switch to dark
    } else {
        themeIcon.className = 'fa-solid fa-sun';  // Sun tells them they can click for light
    }
}

// Data Processing Functions
function deleteSubject(id) {
    subjects = subjects.filter(s => s.id !== id);
    saveData();
    updateUI();
}

function saveData() {
    localStorage.setItem('multiverse_subjects', JSON.stringify(subjects));
}

function generateChaosGrade() {
    return Math.floor(Math.random() * 7) + 4; 
}

function updateUI() {
    renderList();
    calculateAndRenderUniverses();
    generateSuggestions();
}

function renderList() {
    listEl.innerHTML = '';
    [...subjects].reverse().forEach(s => {
        const item = document.createElement('div');
        item.className = 'subject-item';
        item.innerHTML = `
            <div class="subject-info">
                <h4>${s.name}</h4>
                <p>${s.credits} Credits</p>
            </div>
            <div class="subject-grade">${formatGradeText(s.grade)}</div>
            <button class="delete-btn" aria-label="Delete" onclick="deleteSubject(${s.id})">
                <i class="fa-solid fa-trash-can"></i>
            </button>
        `;
        listEl.appendChild(item);
    });
}

function formatGradeText(val) {
    const gradeMap = { 10: 'O', 9: 'A+', 8: 'A', 7: 'B+', 6: 'B', 5: 'C', 0: 'F' };
    return gradeMap[val] || val;
}

// Suggestion Intelligence Engine
function generateSuggestions() {
    if (subjects.length === 0) {
        suggestionEl.textContent = "Add subjects to see what the multiverse predicts for you...";
        return;
    }

    let minGrade = 10;
    let minSubject = "";
    let maxGrade = -1;
    let maxSubject = "";
    let points = 0;
    let credits = 0;

    subjects.forEach(s => {
        // Track lowest performing
        if (s.grade <= minGrade) { minGrade = s.grade; minSubject = s.name; }
        // Track highest performing
        if (s.grade >= maxGrade) { maxGrade = s.grade; maxSubject = s.name; }
        
        points += s.grade * s.credits;
        credits += s.credits;
    });

    const currentCGPA = points / credits;
    let html = '';

    // Core Vibe Check
    if (currentCGPA >= 8.5) {
        html += `🌟 Outstanding trajectory! Your Prime timeline closely mimics the Scholar universe. Keep this pace. `;
    } else if (currentCGPA >= 6.5) {
        html += `🚀 Good progress overall. You're successfully bridging the gap between average and exceptional. `;
    } else {
        html += `⚠️ Danger zone detected. The Slacker timeline is pulling you in. Time to alter your studying strategy! `;
    }

    // Surgical Insights
    html += `<br><br>`;
    if (minSubject && minGrade <= 6) {
        // If they have a B or lower, flag it
        html += `💡 <strong>Action Point:</strong> Focusing your energy on <span class="highlight-subject">${minSubject}</span> (Grade: ${formatGradeText(minGrade)}) will massively boost your CGPA due to its gravitational pull.`;
    } else if (maxSubject && maxGrade >= 8) {
        // If they are excelling everywhere
        html += `💪 Your absolute mastery in <span class="highlight-subject">${maxSubject}</span> proves your capability. Try mapping the exact study methods used there onto other subjects!`;
    } else {
        html += `⚖️ Your grades are surprisingly balanced across the board. Scaling up studying by just 10% everywhere yields mathematical leaps.`;
    }

    suggestionEl.innerHTML = html;
}

// Chart Implementation
function calculateAndRenderUniverses() {
    if (subjects.length === 0) {
        setCGPATexts("0.00", "0.00", "0.00", "0.00");
        updateChartData([], [], [], [], []);
        return;
    }

    let totalCredits = 0, pPrime = 0, pScholar = 0, pSlacker = 0, pChaos = 0;
    const labels = [], dPrime = [], dScholar = [], dSlacker = [], dChaos = [];

    subjects.forEach(s => {
        totalCredits += s.credits;
        
        let gPrime = s.grade;
        let gScholar = s.grade === 0 ? 6 : Math.min(10, s.grade + 2); 
        let gSlacker = Math.max(0, s.grade - 2);  
        let gChaos = s.chaosGrade;

        pPrime += gPrime * s.credits;
        pScholar += gScholar * s.credits;
        pSlacker += gSlacker * s.credits;
        pChaos += gChaos * s.credits;

        labels.push(s.name);
        dPrime.push(gPrime); dScholar.push(gScholar); dSlacker.push(gSlacker); dChaos.push(gChaos);
    });

    setCGPATexts(
        (pPrime / totalCredits).toFixed(2),
        (pScholar / totalCredits).toFixed(2),
        (pSlacker / totalCredits).toFixed(2),
        (pChaos / totalCredits).toFixed(2)
    );
    updateChartData(labels, dPrime, dScholar, dSlacker, dChaos);
}

function setCGPATexts(p, sh, sl, ch) {
    document.getElementById('cgpa-prime').textContent = p;
    document.getElementById('cgpa-scholar').textContent = sh;
    document.getElementById('cgpa-slacker').textContent = sl;
    document.getElementById('cgpa-chaos').textContent = ch;
}

function getSystemColors() {
    const style = getComputedStyle(document.body);
    return {
        grid: style.getPropertyValue('--chart-grid').trim() || 'rgba(255,255,255,0.15)',
        text: style.getPropertyValue('--chart-text').trim() || 'rgba(255,255,255,0.9)'
    };
}

function initChart() {
    const ctx = document.getElementById('radarChart').getContext('2d');
    const sysColors = getSystemColors();
    
    Chart.defaults.font.family = "'Space Grotesk', sans-serif";

    radarChart = new Chart(ctx, {
        type: 'radar',
        data: { labels: [], datasets: [] },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    angleLines: { color: sysColors.grid },
                    grid: { color: sysColors.grid, circular: true },
                    pointLabels: { color: sysColors.text, font: { size: 14, weight: 'bold' }, padding: 20 },
                    ticks: { display: false, min: 0, max: 10, stepSize: 2 }
                }
            },
            plugins: {
                legend: { labels: { color: sysColors.text, padding: 20, usePointStyle: true, pointStyle: 'circle' } },
                tooltip: { backgroundColor: 'rgba(10, 10, 15, 0.95)', titleFont: { size: 14 }, bodyFont: { size: 13 }, padding: 14, cornerRadius: 8 }
            }
        }
    });
}

function updateChartTheme() {
    if(!radarChart) return;
    const sysColors = getSystemColors();
    
    radarChart.options.scales.r.angleLines.color = sysColors.grid;
    radarChart.options.scales.r.grid.color = sysColors.grid;
    radarChart.options.scales.r.pointLabels.color = sysColors.text;
    radarChart.options.plugins.legend.labels.color = sysColors.text;
    
    radarChart.update();
}

function updateChartData(labels, dPrime, dScholar, dSlacker, dChaos) {
    if(!radarChart) return;

    radarChart.data.labels = labels;
    radarChart.data.datasets = [
        { label: 'Prime (Real)', data: dPrime, borderColor: chartColors.prime.border, backgroundColor: chartColors.prime.bg, pointBackgroundColor: chartColors.prime.border, borderWidth: 3, fill: true },
        { label: 'Scholar', data: dScholar, borderColor: chartColors.scholar.border, backgroundColor: chartColors.scholar.bg, pointBackgroundColor: chartColors.scholar.border, borderWidth: 2, borderDash: [5, 5], fill: true },
        { label: 'Slacker', data: dSlacker, borderColor: chartColors.slacker.border, backgroundColor: chartColors.slacker.bg, pointBackgroundColor: chartColors.slacker.border, borderWidth: 2, hidden: true, fill: true },
        { label: 'Chaos', data: dChaos, borderColor: chartColors.chaos.border, backgroundColor: chartColors.chaos.bg, pointBackgroundColor: chartColors.chaos.border, borderWidth: 2, borderDash: [2, 2], hidden: true, fill: true }
    ];
    
    radarChart.update();
}
