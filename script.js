/**
 * ESG Carbon Emission Calculator Logic
 */

// Emission Factors (Mock values representative for demonstration)
const EMISSION_FACTORS = {
    gasoline: 0.00236,   // tons CO2e per liter
    diesel: 0.00268,     // tons CO2e per liter
    naturalGas: 0.00188, // tons CO2e per degree
    electricity: 0.000495, // tons CO2e per kWh (Taiwan 2022 factor approx)
    water: 0.00015,      // tons CO2e per degree (m3)
    flight: 0.00018,     // tons CO2e per km
    waste: 0.0020        // tons CO2e per kg
};

let emissionChart = null;

document.addEventListener('DOMContentLoaded', () => {
    // Dark mode toggle functionality
    const toggleSwitch = document.querySelector('.theme-switch input[type="checkbox"]');
    const currentTheme = localStorage.getItem('theme');

    if (currentTheme) {
        document.documentElement.setAttribute('data-theme', currentTheme);
        if (currentTheme === 'dark') {
            toggleSwitch.checked = true;
        }
    } else {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            document.documentElement.setAttribute('data-theme', 'dark');
            toggleSwitch.checked = true;
        }
    }

    toggleSwitch.addEventListener('change', function(e) {
        if (e.target.checked) {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.setAttribute('data-theme', 'light');
            localStorage.setItem('theme', 'light');
        }
        if(emissionChart) {
            updateChartColors();
        }
    });

    // Calculate Button Event
    document.getElementById('calculateBtn').addEventListener('click', calculateEmissions);

    // Print Button Event
    document.getElementById('printBtn').addEventListener('click', () => {
        window.print();
    });
});

function calculateEmissions() {
    // 1. Retrieve UI inputs
    const companyName = document.getElementById('companyName').value || '未命名企業';
    const industryElement = document.getElementById('industry');
    const industry = industryElement.options[industryElement.selectedIndex].text;
    const employees = parseInt(document.getElementById('employees').value) || 1;

    // Scope 1 inputs
    const s1_gasoline = parseFloat(document.getElementById('s1_gasoline').value) || 0;
    const s1_diesel = parseFloat(document.getElementById('s1_diesel').value) || 0;
    const s1_ng = parseFloat(document.getElementById('s1_ng').value) || 0;
    
    // Scope 2 inputs
    const s2_electricity = parseFloat(document.getElementById('s2_electricity').value) || 0;
    const s2_water = parseFloat(document.getElementById('s2_water').value) || 0;
    
    // Scope 3 inputs
    const s3_flight = parseFloat(document.getElementById('s3_flight').value) || 0;
    const s3_waste = parseFloat(document.getElementById('s3_waste').value) || 0;

    // 2. Perform Calculations
    const s1_emission = (s1_gasoline * EMISSION_FACTORS.gasoline) + 
                        (s1_diesel * EMISSION_FACTORS.diesel) + 
                        (s1_ng * EMISSION_FACTORS.naturalGas);

    const s2_emission = (s2_electricity * EMISSION_FACTORS.electricity) + 
                        (s2_water * EMISSION_FACTORS.water);

    const s3_emission = (s3_flight * EMISSION_FACTORS.flight) + 
                        (s3_waste * EMISSION_FACTORS.waste);

    const total_emission = s1_emission + s2_emission + s3_emission;
    const actual_total = total_emission === 0 ? 0.00001 : total_emission; // prevent div by 0

    const s1_pct = (s1_emission / actual_total) * 100;
    const s2_pct = (s2_emission / actual_total) * 100;
    const s3_pct = (s3_emission / actual_total) * 100;

    const per_capita = total_emission / employees;

    // 3. Update Report UI Elements
    document.getElementById('reportCompanyName').textContent = `${companyName} 碳足跡報告`;
    document.getElementById('reportIndustry').textContent = industry;
    document.getElementById('reportEmployees').textContent = employees;

    // Number animation
    animateValue("totalCO2", parseFloat(document.getElementById('totalCO2').innerText) || 0, total_emission, 1000);
    animateValue("perCapitaCO2", parseFloat(document.getElementById('perCapitaCO2').innerText) || 0, per_capita, 1000);

    // Update table values
    document.getElementById('res_s1_val').textContent = s1_emission.toFixed(2);
    document.getElementById('res_s1_pct').textContent = (total_emission === 0 ? 0 : s1_pct).toFixed(1) + '%';
    
    document.getElementById('res_s2_val').textContent = s2_emission.toFixed(2);
    document.getElementById('res_s2_pct').textContent = (total_emission === 0 ? 0 : s2_pct).toFixed(1) + '%';
    
    document.getElementById('res_s3_val').textContent = s3_emission.toFixed(2);
    document.getElementById('res_s3_pct').textContent = (total_emission === 0 ? 0 : s3_pct).toFixed(1) + '%';

    // 4. Render Chart & Suggestions
    renderChart(s1_emission, s2_emission, s3_emission);
    generateSuggestions(s1_pct, s2_pct, s3_pct, total_emission);

    // 5. Display the results section
    const resultsSection = document.getElementById('results');
    resultsSection.classList.remove('hidden');
    
    // Smooth scroll down to results
    setTimeout(() => {
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
}

function renderChart(s1, s2, s3) {
    const ctx = document.getElementById('emissionChart').getContext('2d');
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#c9d1d9' : '#57606a';
    const borderColor = isDark ? '#161b22' : '#ffffff';

    if (emissionChart) {
        // Update existing chart data instead of destroying to allow animation
        emissionChart.data.datasets[0].data = [s1, s2, s3];
        emissionChart.update();
        return;
    }

    emissionChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['範疇一 (直接排放)', '範疇二 (間接能源)', '範疇三 (其他間接)'],
            datasets: [{
                data: [s1, s2, s3],
                backgroundColor: ['#ff7b72', '#79c0ff', '#d2a8ff'],
                borderWidth: 2,
                borderColor: borderColor,
                hoverOffset: 8,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { 
                        color: textColor, 
                        font: { family: "'Noto Sans TC', sans-serif", size: 13 },
                        padding: 20
                    }
                },
                tooltip: {
                    backgroundColor: isDark ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.9)',
                    titleColor: isDark ? '#fff' : '#000',
                    bodyColor: isDark ? '#ccc' : '#333',
                    borderColor: isDark ? '#30363d' : '#d0d7de',
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        label: function(context) {
                            let label = context.label || '';
                            if (label) label += ': ';
                            if (context.parsed !== null) label += context.parsed.toFixed(2) + ' 噸 CO2e';
                            return label;
                        }
                    }
                }
            },
            cutout: '70%',
            animation: {
                animateScale: true,
                animateRotate: true
            }
        }
    });
}

function updateChartColors() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#c9d1d9' : '#57606a';
    const borderColor = isDark ? '#161b22' : '#ffffff';

    if(emissionChart) {
        emissionChart.options.plugins.legend.labels.color = textColor;
        emissionChart.options.plugins.tooltip.backgroundColor = isDark ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.9)';
        emissionChart.options.plugins.tooltip.titleColor = isDark ? '#fff' : '#000';
        emissionChart.options.plugins.tooltip.bodyColor = isDark ? '#ccc' : '#333';
        emissionChart.options.plugins.tooltip.borderColor = isDark ? '#30363d' : '#d0d7de';
        
        emissionChart.data.datasets[0].borderColor = borderColor;
        emissionChart.update();
    }
}

function generateSuggestions(s1_pct, s2_pct, s3_pct, total) {
    const list = document.getElementById('suggestionList');
    list.innerHTML = ''; // clear old
    
    let suggestions = [];

    if (total === 0) {
        suggestions.push("目前沒有輸入任何排放數據，請填寫上方的排放源資料。");
    } else {
        const maxScope = Math.max(s1_pct, s2_pct, s3_pct);
        
        if (s1_pct === maxScope) {
            suggestions.push("🌿 您的「範疇一」比例最高。建議優先評估將公務車隊逐步汰換為電動車(EV)或油電混合車。");
            suggestions.push("🏭 檢查工廠或辦公室的天然氣等化石燃料設備，評估是否能轉型為高能效或電氣化設備。");
        } else if (s2_pct === maxScope) {
            suggestions.push("💡 您的「範疇二」比例最高。強烈建議優先導入節能設備，如 LED 智慧照明、高效率空調系統或冰水主機。");
            suggestions.push("☀️ 可評估在廠區/辦公大樓建置太陽能板，或直接購買綠電憑證 (REC)，從源頭脫碳。");
        } else {
            suggestions.push("✈️ 您的「範疇三」比例最高。建議多採用視訊會議取代實體跨國或遠距離商務旅行。");
            suggestions.push("🚌 鼓勵員工共乘、搭乘大眾運輸工具通勤，或給予遠距工作 (WFH) 的彈性以降低通勤碳排。");
            suggestions.push("♻️ 落實辦公室與生產線的廢棄物減量，加強資源回收與循環經濟政策。");
        }
        
        suggestions.push("📊 建議建立定期的溫室氣體盤查機制 (如導入 ISO 14064 系統)，持續追蹤減碳成效與設立 SBTi 減碳目標。");
    }

    // Append to DOM with a slight delay for animation effect
    suggestions.forEach((text, index) => {
        setTimeout(() => {
            const li = document.createElement('li');
            li.style.opacity = '0';
            li.style.transform = 'translateY(10px)';
            li.style.transition = 'all 0.4s ease';
            li.textContent = text;
            list.appendChild(li);
            
            // trigger reflow
            void li.offsetWidth;
            li.style.opacity = '1';
            li.style.transform = 'translateY(0)';
        }, index * 150);
    });
}

function animateValue(id, start, end, duration) {
    if (start === end) {
        document.getElementById(id).innerHTML = end.toFixed(2);
        return;
    }
    const obj = document.getElementById(id);
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const current = start + easeOut * (end - start);
        obj.innerHTML = current.toFixed(2);
        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            obj.innerHTML = end.toFixed(2);
        }
    };
    window.requestAnimationFrame(step);
}
