document.addEventListener('DOMContentLoaded', () => {
    
    // --- Chart.js Configuration for Learning Behavior Tracker ---
    const chartCanvas = document.getElementById('behaviorChart');
    const ctx = chartCanvas && chartCanvas.getContext('2d');

    if (ctx && typeof Chart !== 'undefined') {
    
    // Gradient for the chart line
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(14, 165, 233, 0.5)'); // brand-500
    gradient.addColorStop(1, 'rgba(14, 165, 233, 0.0)');

    const behaviorChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Session 1', 'Session 2', 'Session 3', 'Session 4', 'Session 5', 'Session 6'],
            datasets: [
                {
                    label: 'Focus & Accuracy Score',
                    data: [65, 72, 68, 85, 82, 91],
                    borderColor: '#0ea5e9', // brand-500
                    backgroundColor: gradient,
                    borderWidth: 3,
                    pointBackgroundColor: '#fff',
                    pointBorderColor: '#0ea5e9',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    fill: true,
                    tension: 0.4 // Smooth curves
                },
                {
                    label: 'Mistake Rate',
                    data: [40, 35, 38, 20, 22, 12],
                    borderColor: '#f43f5e', // rose-500
                    borderWidth: 2,
                    borderDash: [5, 5],
                    pointBackgroundColor: '#f43f5e',
                    pointRadius: 2,
                    fill: false,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        font: {
                            family: "'Inter', sans-serif",
                            size: 12,
                            weight: '600'
                        },
                        usePointStyle: true,
                        boxWidth: 8
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    titleFont: { family: "'Inter', sans-serif", size: 13 },
                    bodyFont: { family: "'Inter', sans-serif", size: 13 },
                    padding: 12,
                    cornerRadius: 12,
                    displayColors: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.04)',
                        drawBorder: false
                    },
                    ticks: {
                        font: { family: "'Inter', sans-serif", size: 11, weight: '500' },
                        color: '#64748b'
                    }
                },
                x: {
                    grid: {
                        display: false,
                        drawBorder: false
                    },
                    ticks: {
                        font: { family: "'Inter', sans-serif", size: 11, weight: '500' },
                        color: '#64748b'
                    }
                }
            },
            interaction: {
                mode: 'index',
                intersect: false,
            },
        }
    });
    }

    // --- Simulated Live AI Updates ---
    
    // Animate stats to make them feel "live"
    const paceEl = document.getElementById('stat-pace');
    const focusEl = document.getElementById('stat-focus');
    const readingEl = document.getElementById('stat-reading');

    const paces = ['Medium', 'Medium-Fast', 'Fast', 'Optimized'];
    let paceIndex = 1;

    if (focusEl) setInterval(() => {
        // Fluctuate focus score slightly
        const currentFocus = parseInt(focusEl.innerText);
        const diff = Math.floor(Math.random() * 5) - 2; // -2 to +2
        let newFocus = currentFocus + diff;
        if (newFocus > 99) newFocus = 99;
        if (newFocus < 75) newFocus = 75;
        focusEl.innerText = `${newFocus}%`;

    }, 3000);

    // AI Insight Dynamic update simulation
    const insight1 = document.getElementById('ai-insight-1');
    const insight2 = document.getElementById('ai-insight-2');
    
    if (insight2) setTimeout(() => {
        // Simulate the AI dynamically detecting a new pattern after some time
        insight2.classList.remove('from-rose-50', 'border-rose-100');
        insight2.classList.add('from-emerald-50', 'border-emerald-100', 'transition-all', 'duration-500');
        
        insight2.innerHTML = `
            <div class="text-2xl pt-1">📈</div>
            <div>
                <h5 class="font-bold text-emerald-900 text-sm mb-1">Improvement Detected</h5>
                <p class="text-sm text-emerald-700 font-medium leading-relaxed">Fraction denominator accuracy has increased to 90%. Removing step-by-step guidance and increasing challenge level.</p>
            </div>
        `;
    }, 8000);

});
