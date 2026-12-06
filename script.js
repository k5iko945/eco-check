const STORAGE_KEY = 'ecoCheck_assessments';
const PAGE_SIZE = 8;
const weights = {
    q1: { yes: 2, no: 0 },
    q2: { yes: 2, no: 0 },
    q3: { yes: -2, no: 1 },
    q4: { yes: 1, no: -1 },
    q5: { good: 2, mixed: 0, bad: -2 }
};
const gradeMap = [
    { max: -3, grade: 'F', description: 'Very high greenwashing risk – likely misleading.' },
    { max: -1, grade: 'D', description: 'High greenwashing risk – several red flags.' },
    { max: 2, grade: 'C', description: 'Moderate risk – some good points, but concerns remain.' },
    { max: 4, grade: 'B', description: 'Low risk – fairly transparent and responsible.' },
    { max: 8, grade: 'A', description: 'Very low risk – strong signs of transparency and responsibility.' }
];
const advice = {
    A: 'Look for third-party certifications and transparent evidence to confirm these answers.',
    B: 'Check the packaging and ingredient disclosures for areas that could improve.',
    C: 'Some signals are mixed. Verify specific claims and look for independent evidence.',
    D: 'Several red flags are present. Verify claims independently before trusting them.',
    F: 'The answers indicate a high risk. Seek independent evidence and consider alternatives.'
};
const gradeColors = {
    A: 'bg-green-100 text-green-800',
    B: 'bg-green-50 text-green-600',
    C: 'bg-yellow-100 text-yellow-800',
    D: 'bg-orange-100 text-orange-800',
    F: 'bg-red-100 text-red-800'
};

const $ = id => document.getElementById(id);
const searchInput = $('search');
const results = $('results');
const notice = $('databaseNotice');
const pageStatus = $('pageStatus');
let currentPage = 1;
let assessments = loadAssessments();
let latestAssessment = null;

function loadAssessments() {
    try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(stored) ? stored : [];
    } catch (error) {
        console.error('Could not read saved EcoCheck assessments.', error);
        showNotice('Saved assessments could not be read from this browser.', true);
        return [];
    }
}

function showNotice(message, isError = false) {
    notice.textContent = message;
    notice.classList.toggle('text-red-700', isError);
    notice.classList.toggle('text-green-700', !isError);
    notice.classList.remove('hidden');
}

function scoreAnswers(answers) {
    const score = Object.entries(weights).reduce((total, [question, values]) => {
        return total + values[answers[question]];
    }, 0);
    const result = gradeMap.find(level => score <= level.max);
    return { score, grade: result.grade, description: result.description };
}

function updateStats() {
    const grades = assessments.map(item => item.grade);
    $('totalProducts').textContent = assessments.length;
    $('countA').textContent = grades.filter(grade => grade === 'A').length;
    $('countF').textContent = grades.filter(grade => grade === 'F').length;
    const average = grades.length
        ? String.fromCharCode(65 + Math.round(grades.reduce((sum, grade) => sum + grade.charCodeAt(0) - 65, 0) / grades.length))
        : '-';
    $('avgGrade').textContent = average;
}

function filteredAssessments() {
    const term = searchInput.value.trim().toLocaleLowerCase();
    const category = $('categoryFilter').value;
    const grade = $('gradeFilter').value;
    const sort = $('sortOrder').value;
    return assessments
        .filter(item => (!term || `${item.name} ${item.brand}`.toLocaleLowerCase().includes(term))
            && (!category || item.category === category)
            && (!grade || item.grade === grade))
        .sort((a, b) => sort === 'oldest'
            ? a.createdAt.localeCompare(b.createdAt)
            : sort === 'grade'
                ? a.grade.localeCompare(b.grade) || a.name.localeCompare(b.name)
                : b.createdAt.localeCompare(a.createdAt));
}

function renderAssessments() {
    const matches = filteredAssessments();
    const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
    currentPage = Math.min(currentPage, pageCount);
    const pageItems = matches.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
    results.replaceChildren();
    $('emptyState').classList.toggle('hidden', assessments.length !== 0 || matches.length !== 0);
    $('noMatches').classList.toggle('hidden', assessments.length === 0 || matches.length !== 0);

    pageItems.forEach(item => {
        const card = document.createElement('article');
        card.className = 'bg-white rounded-lg shadow-md p-4 card';
        const header = document.createElement('div');
        header.className = 'flex justify-between items-start gap-3';
        const info = document.createElement('div');
        const name = document.createElement('h3');
        name.className = 'font-bold text-lg';
        name.textContent = item.name || 'Unnamed product';
        const brand = document.createElement('p');
        brand.className = 'text-gray-600';
        brand.textContent = item.brand || 'Brand not provided';
        info.append(name, brand);
        const badge = document.createElement('span');
        badge.className = `grade-badge text-2xl font-bold px-3 py-1 rounded-full ${gradeColors[item.grade]}`;
        badge.textContent = item.grade;
        header.append(info, badge);
        const summary = document.createElement('p');
        summary.className = 'mt-2 text-sm text-gray-700';
        summary.textContent = `${item.description} Score: ${item.score}.`;
        const details = document.createElement('details');
        details.className = 'mt-3 text-sm border-t pt-3';
        const summaryLabel = document.createElement('summary');
        summaryLabel.className = 'text-blue-600 cursor-pointer';
        summaryLabel.textContent = 'Assessment details';
        const answers = document.createElement('p');
        answers.className = 'mt-2 text-gray-600';
        answers.textContent = `Certifications: ${item.answers.q1}; packaging: ${item.answers.q2}; vague claims: ${item.answers.q3}; disclosure: ${item.answers.q4}; brand reputation: ${item.answers.q5}.`;
        const date = document.createElement('p');
        date.className = 'text-xs text-gray-400 mt-2';
        date.textContent = `Submitted ${new Date(item.createdAt).toLocaleString()} · Anonymous browser submission`;
        details.append(summaryLabel, answers, date);
        card.append(header, summary, details);
        results.append(card);
    });

    pageStatus.textContent = matches.length
        ? `Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, matches.length)} of ${matches.length}`
        : 'No assessments';
    $('previousPage').disabled = currentPage <= 1;
    $('nextPage').disabled = currentPage >= pageCount;
    $('previousPage').classList.toggle('opacity-50', currentPage <= 1);
    $('nextPage').classList.toggle('opacity-50', currentPage >= pageCount);
    updateStats();
}

function showTab(tabNumber) {
    [1, 2, 3].forEach(number => {
        $(`tab${number}`).classList.toggle('hidden-tab', number !== tabNumber);
        $(`tab${number}Btn`).classList.toggle('active', number === tabNumber);
    });
}

[$('tab1Btn'), $('tab2Btn'), $('tab3Btn')].forEach((button, index) => {
    button.addEventListener('click', () => showTab(index + 1));
});

['input', 'change'].forEach(eventName => {
    [searchInput, $('categoryFilter'), $('gradeFilter'), $('sortOrder')].forEach(control => {
        control.addEventListener(eventName, () => {
            currentPage = 1;
            renderAssessments();
        });
    });
});
$('previousPage').addEventListener('click', () => {
    currentPage--;
    renderAssessments();
});
$('nextPage').addEventListener('click', () => {
    currentPage++;
    renderAssessments();
});

$('checkerForm').addEventListener('submit', event => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const answers = Object.fromEntries(Object.keys(weights).map(key => [key, formData.get(key)]));
    if (Object.values(answers).some(value => !value)) {
        showNotice('Please answer all five questions to get a result.', true);
        return;
    }

    const result = scoreAnswers(answers);
    latestAssessment = {
        id: crypto.randomUUID(),
        name: $('checkerProductName').value.trim(),
        brand: $('checkerBrand').value.trim(),
        category: $('checkerCategory').value,
        answers,
        ...result,
        createdAt: new Date().toISOString()
    };
    $('checkerProductNameResult').textContent = latestAssessment.name || 'Unnamed product';
    $('checkerGrade').textContent = result.grade;
    $('checkerGrade').className = `grade-badge font-bold px-6 py-2 rounded-full ${gradeColors[result.grade]}`;
    $('checkerExplanation').textContent = `${result.description} EcoCheck score: ${result.score} (range −5 to 8). This is a checklist-based estimate, not independent product verification.`;
    $('checkerAdvice').textContent = advice[result.grade];
    $('checkerForm').classList.add('hidden');
    $('checkerResult').classList.remove('hidden');
    showNotice('Assessment complete. Your answers were processed in this browser.');
});

$('saveAssessment').addEventListener('click', () => {
    if (!latestAssessment) return;
    try {
        assessments = [latestAssessment, ...assessments];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(assessments));
        currentPage = 1;
        renderAssessments();
        showNotice('Assessment saved to this browser and added to the product database. It is not shared with other users.');
        $('saveAssessment').disabled = true;
    } catch (error) {
        assessments = assessments.filter(item => item.id !== latestAssessment.id);
        console.error('Could not save EcoCheck assessment.', error);
        showNotice('Could not save the assessment in this browser. Check available storage and try again.', true);
    }
});

$('newCheck').addEventListener('click', () => {
    $('checkerForm').reset();
    $('checkerForm').classList.remove('hidden');
    $('checkerResult').classList.add('hidden');
    $('saveAssessment').disabled = false;
    latestAssessment = null;
});

$('exportAssessments').addEventListener('click', () => {
    const file = new Blob([JSON.stringify(assessments, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'ecocheck-assessments.json';
    link.click();
    URL.revokeObjectURL(link.href);
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('checkerResult').classList.contains('hidden')) {
        $('newCheck').click();
    }
});

renderAssessments();
if (!localStorage.getItem(STORAGE_KEY)) {
    showNotice('This database starts empty. Assessments are saved only in this browser until a shared backend is connected.');
}
