// Zmienne systemowe
const SERVER_URL = window.location.hostname === 'publisher-front-roan.vercel.app'
    ? 'https://publisher-api.duckdns.org'
    : 'https://publisher-api.duckdns.org/dev'; // Pamiętaj o zmianie na IP na czas testów z iPada
let allReels = []; 
let viewYear = new Date().getFullYear();
let viewMonth = new Date().getMonth(); // 0-11

// Elementy nawigacji
const calendarView = document.getElementById('calendarView');
const formView = document.getElementById('formView');
const goToFormBtn = document.getElementById('goToFormBtn');
const goToCalendarBtn = document.getElementById('goToCalendarBtn');

const prevMonthBtn = document.getElementById('prevMonthBtn');
const nextMonthBtn = document.getElementById('nextMonthBtn');
const todayBtn = document.getElementById('todayBtn');

prevMonthBtn.addEventListener('click', () => {
    viewMonth--;
    if (viewMonth < 0) {
        viewMonth = 11;
        viewYear--;
    }
    renderCalendarGrid();
});

nextMonthBtn.addEventListener('click', () => {
    viewMonth++;
    if (viewMonth > 11) {
        viewMonth = 0;
        viewYear++;
    }
    renderCalendarGrid();
});

todayBtn.addEventListener('click', () => {
    const teraz = new Date();
    viewYear = teraz.getFullYear();
    viewMonth = teraz.getMonth();
    renderCalendarGrid();
});

// Elementy formularza
const fileInput = document.getElementById('videoFile');
const thumbnailInput = document.getElementById('thumbnailFile');
const thumbnailPreviewContainer = document.getElementById('thumbnailPreviewContainer');
const thumbnailPreview = document.getElementById('thumbnailPreview');
const clearThumbnailBtn = document.getElementById('clearThumbnailBtn');
const submitBtn = document.getElementById('submitBtn');
const form = document.getElementById('uploadForm');
const publishNowCb = document.getElementById('publishNow');
const dateContainer = document.getElementById('datePickerContainer');
const scheduleDateInput = document.getElementById('scheduleDate');

// Elementy modala edycji
const editModal = document.getElementById('editModal');
const editModalTitle = document.getElementById('editModalTitle');
const editModalMeta = document.getElementById('editModalMeta');
const editDescriptionInput = document.getElementById('editDescription');
const editCharHint = document.getElementById('editCharHint');
const saveEditBtn = document.getElementById('saveEditBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const deleteFromModalBtn = document.getElementById('deleteFromModalBtn');
let editingReel = null;

function updateCharHint() {
    const len = editDescriptionInput.value.length;
    editCharHint.innerText = `${len} znaków (YouTube użyje pierwszych 100 jako tytułu)`;
}

function openEditModal(reel) {
    editingReel = reel;
    const isPublished = reel.status === 'published';
    const platformsLabel = reel.platforms.map(p => p.toUpperCase()).join(', ');
    const dateLabel = reel.date ? reel.date.replace('T', ' ') : '';

    editModalTitle.innerText = isPublished ? 'Szczegóły rolki' : 'Edytuj opis';
    editModalMeta.innerText = `${platformsLabel} • ${dateLabel}${isPublished ? ' • Opublikowana' : ''}`;
    editDescriptionInput.value = reel.description || '';
    editDescriptionInput.disabled = isPublished;
    updateCharHint();

    saveEditBtn.style.display = isPublished ? 'none' : 'block';
    saveEditBtn.disabled = false;
    saveEditBtn.innerText = 'Zapisz opis';
    deleteFromModalBtn.innerText = isPublished ? 'Usuń wpis z historii' : 'Anuluj publikację i usuń wideo';

    editModal.classList.add('active');
}

function closeEditModal() {
    editModal.classList.remove('active');
    editingReel = null;
}

editDescriptionInput.addEventListener('input', updateCharHint);
cancelEditBtn.addEventListener('click', closeEditModal);
editModal.addEventListener('click', (e) => {
    if (e.target === editModal) closeEditModal();
});

saveEditBtn.addEventListener('click', async () => {
    if (!editingReel) return;

    saveEditBtn.disabled = true;
    saveEditBtn.innerText = 'Zapisywanie...';

    try {
        const response = await fetch(`${SERVER_URL}/update/${editingReel.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ description: editDescriptionInput.value })
        });

        if (response.ok) {
            closeEditModal();
            await fetchCalendarData();
        } else {
            const err = await response.json().catch(() => ({}));
            alert(err.detail || 'Nie udało się zapisać opisu.');
            saveEditBtn.disabled = false;
            saveEditBtn.innerText = 'Zapisz opis';
        }
    } catch (error) {
        alert('Brak połączenia z serwerem.');
        saveEditBtn.disabled = false;
        saveEditBtn.innerText = 'Zapisz opis';
    }
});

deleteFromModalBtn.addEventListener('click', async () => {
    if (!editingReel) return;

    const isPublished = editingReel.status === 'published';
    const msg = isPublished
        ? 'Ta rolka została już opublikowana. Czy na pewno chcesz usunąć ten wpis z historii?'
        : 'Czy na pewno chcesz anulować publikację i usunąć wideo z serwera?';

    if (!confirm(msg)) return;

    try {
        const response = await fetch(`${SERVER_URL}/delete/${editingReel.id}`, { method: 'DELETE' });
        if (response.ok) {
            closeEditModal();
            await fetchCalendarData();
        } else {
            alert('Wystąpił błąd po stronie serwera.');
        }
    } catch (error) {
        alert('Brak połączenia z serwerem.');
    }
});

// Inicjalizacja przy starcie
document.addEventListener('DOMContentLoaded', fetchCalendarData);

setInterval(() => {
    if (calendarView.classList.contains('active')) {
        fetchCalendarData();
    }
}, 10000);

// Nawigacja między ekranami
goToFormBtn.addEventListener('click', () => {
    calendarView.classList.remove('active');
    formView.classList.add('active');
});

goToCalendarBtn.addEventListener('click', () => {
    formView.classList.remove('active');
    calendarView.classList.add('active');
});

// Logika ukrywania kalendarza
publishNowCb.addEventListener('change', () => {
    if (publishNowCb.checked) {
        dateContainer.style.display = 'none';
        scheduleDateInput.required = false;
    } else {
        dateContainer.style.display = 'block';
        scheduleDateInput.required = true;
    }
});

// Odblokowanie przycisku zapisu
fileInput.addEventListener('change', () => {
    submitBtn.disabled = !fileInput.value;
});

// Podgląd miniaturki
thumbnailInput.addEventListener('change', () => {
    const thumbFile = thumbnailInput.files[0];
    if (thumbFile) {
        thumbnailPreview.src = URL.createObjectURL(thumbFile);
        thumbnailPreviewContainer.style.display = 'block';
    } else {
        thumbnailPreviewContainer.style.display = 'none';
        thumbnailPreview.src = '';
    }
});

clearThumbnailBtn.addEventListener('click', () => {
    thumbnailInput.value = '';
    thumbnailPreviewContainer.style.display = 'none';
    thumbnailPreview.src = '';
});

// WYSYŁKA FORMULARZA
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = fileInput.files[0];
    const desc = document.getElementById('description').value;
    
    let date = scheduleDateInput.value;
    if (publishNowCb.checked) {
        date = "TERAZ";
    }
    
    const selectedPlatforms = Array.from(document.querySelectorAll('.platform-cb:checked')).map(cb => cb.value);
    if (selectedPlatforms.length === 0) {
        alert("Wybierz przynajmniej jedną platformę!");
        return;
    }

    submitBtn.disabled = true;
    submitBtn.innerText = "Wysyłanie na serwer...";

    const formData = new FormData();
    formData.append('video', file);
    const thumbFile = thumbnailInput.files[0];
    if (thumbFile) {
        formData.append('thumbnail', thumbFile);
    }
    formData.append('description', desc);
    formData.append('schedule_date', date);
    formData.append('platforms', JSON.stringify(selectedPlatforms));

    try {
        const response = await fetch(`${SERVER_URL}/upload`, { method: 'POST', body: formData });
        if (response.ok) {
            form.reset();
            thumbnailPreviewContainer.style.display = 'none';
            thumbnailPreview.src = '';
            submitBtn.disabled = true;
            submitBtn.innerText = "Zaplanuj";
            
            formView.classList.remove('active');
            calendarView.classList.add('active');
            await fetchCalendarData();
        } else {
            alert("Błąd zapisu na serwerze.");
            submitBtn.innerText = "Zaplanuj";
        }
    } catch (error) {
        alert("Brak połączenia z serwerem.");
        submitBtn.innerText = "Zaplanuj";
    }
});

// POBIERANIE DANYCH Z SERWERA
async function fetchCalendarData() {
    try {
        const response = await fetch(`${SERVER_URL}/scheduled`);
        allReels = await response.json();
        renderCalendarGrid();
    } catch (error) {
        console.error("Błąd pobierania kalendarza", error);
    }
}

async function deleteAllReelsForDay(dateStr, reels, btn) {
    if (!reels.length) return;

    const pendingCount = reels.filter(r => r.status !== 'published').length;
    const publishedCount = reels.filter(r => r.status === 'published').length;

    const details = [];
    if (pendingCount > 0) details.push(`• Zaplanowane: ${pendingCount}`);
    if (publishedCount > 0) details.push(`• Opublikowane (z historii): ${publishedCount}`);

    const msg = `Czy na pewno chcesz usunąć wszystkie wpisy z dnia ${dateStr}?\n\n${details.join('\n')}`;
    if (!confirm(msg)) return;

    btn.disabled = true;
    btn.innerText = '…';

    let failed = 0;
    for (const reel of reels) {
        try {
            const response = await fetch(`${SERVER_URL}/delete/${reel.id}`, { method: 'DELETE' });
            if (!response.ok) failed++;
        } catch (error) {
            failed++;
        }
    }

    if (failed > 0) {
        alert(`Nie udało się usunąć ${failed} z ${reels.length} wpisów.`);
    }

    await fetchCalendarData();
}

// RYSOWANIE SIATKI MIESIĄCA I ROLEK
function renderCalendarGrid() {
    const daysGrid = document.getElementById('daysGrid');
    const monthYearLabel = document.getElementById('monthYearLabel');
    daysGrid.innerHTML = '';

    const dzisiaj = new Date();
    const rok = viewYear;
    const miesiac = viewMonth;

    todayBtn.disabled = (rok === dzisiaj.getFullYear() && miesiac === dzisiaj.getMonth());
    
    const nazwyMiesiecy = ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"];
    monthYearLabel.innerText = `${nazwyMiesiecy[miesiac]} ${rok}`;

    const liczbaDni = new Date(rok, miesiac + 1, 0).getDate();
    let pierwszyDzien = new Date(rok, miesiac, 1).getDay();
    pierwszyDzien = pierwszyDzien === 0 ? 6 : pierwszyDzien - 1; 

    for (let i = 0; i < pierwszyDzien; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'day-cell empty';
        daysGrid.appendChild(emptyCell);
    }

    for (let dzien = 1; dzien <= liczbaDni; dzien++) {
        const dayCell = document.createElement('div');
        dayCell.className = 'day-cell';
        
        if (
            dzien === dzisiaj.getDate() &&
            miesiac === dzisiaj.getMonth() &&
            rok === dzisiaj.getFullYear()
        ) {
            dayCell.classList.add('today');
        }

        const dzienString = dzien.toString().padStart(2, '0');
        const miesiacString = (miesiac + 1).toString().padStart(2, '0');
        const prefixDaty = `${rok}-${miesiacString}-${dzienString}`;

        const rolkiNaTenDzien = allReels.filter(reel => reel.date.startsWith(prefixDaty));

        const dayHeader = document.createElement('div');
        dayHeader.className = 'day-header';

        if (rolkiNaTenDzien.length > 0) {
            const clearDayBtn = document.createElement('button');
            clearDayBtn.type = 'button';
            clearDayBtn.className = 'clear-day-btn';
            clearDayBtn.title = `Usuń wszystkie rolki z ${prefixDaty}`;
            clearDayBtn.setAttribute('aria-label', `Usuń wszystkie rolki z ${prefixDaty}`);
            clearDayBtn.innerText = '×';
            clearDayBtn.addEventListener('click', () => deleteAllReelsForDay(prefixDaty, rolkiNaTenDzien, clearDayBtn));
            dayHeader.appendChild(clearDayBtn);
        }

        const dateLabel = document.createElement('div');
        dateLabel.className = 'day-number';
        dateLabel.innerText = dzien;
        dayHeader.appendChild(dateLabel);

        dayCell.appendChild(dayHeader);

        rolkiNaTenDzien.forEach(reel => {
            const godzina = reel.date.split('T')[1] || "";
            const krotkiOpis = reel.description ? 
                (reel.description.length > 15 ? reel.description.substring(0, 15) + '...' : reel.description) 
                : 'Brak opisu';

            reel.platforms.forEach(platform => {
                const divRolki = document.createElement('div');
                divRolki.className = `mini-reel ${platform}`;
                
                let nazwaPlatformy = platform.toUpperCase();

                // HISTORIA: Ustawianie wyglądu w zależności od statusu
                if (reel.status === 'published') {
                    divRolki.classList.add('published');
                    divRolki.innerText = `✅ ${nazwaPlatformy}: ${krotkiOpis}`;
                } else if (reel.date !== "TERAZ" && reel.date <= dzisiaj.toISOString().substring(0, 16)) {
                    divRolki.classList.add('teraz');
                    divRolki.innerText = `⏳ ${nazwaPlatformy}: ${krotkiOpis}`;
                } else {
                    divRolki.innerText = `${godzina} ${nazwaPlatformy}: ${krotkiOpis}`;
                }

                // Obsługa kliknięcia (usuwanie)
                divRolki.addEventListener('click', () => {
                    openEditModal(reel);
                });
                
                dayCell.appendChild(divRolki);
            });
        });

        daysGrid.appendChild(dayCell);
    }
}