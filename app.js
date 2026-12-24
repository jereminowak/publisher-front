// Zmienne systemowe
const SERVER_URL = 'https://publisher-api.duckdns.org/dev'; // Pamiętaj o zmianie na IP na czas testów z iPada
let allReels = []; 

// Elementy nawigacji
const calendarView = document.getElementById('calendarView');
const formView = document.getElementById('formView');
const goToFormBtn = document.getElementById('goToFormBtn');
const goToCalendarBtn = document.getElementById('goToCalendarBtn');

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

// RYSOWANIE SIATKI MIESIĄCA I ROLEK
function renderCalendarGrid() {
    const daysGrid = document.getElementById('daysGrid');
    const monthYearLabel = document.getElementById('monthYearLabel');
    daysGrid.innerHTML = '';

    const dzisiaj = new Date();
    const rok = dzisiaj.getFullYear();
    const miesiac = dzisiaj.getMonth(); 
    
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
        
        if (dzien === dzisiaj.getDate()) {
            dayCell.classList.add('today');
        }

        const dateLabel = document.createElement('div');
        dateLabel.className = 'day-number';
        dateLabel.innerText = dzien;
        dayCell.appendChild(dateLabel);

        const dzienString = dzien.toString().padStart(2, '0');
        const miesiacString = (miesiac + 1).toString().padStart(2, '0');
        const prefixDaty = `${rok}-${miesiacString}-${dzienString}`;

        const rolkiNaTenDzien = allReels.filter(reel => reel.date.startsWith(prefixDaty));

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
                divRolki.addEventListener('click', async () => {
                    if (reel.status === 'published') {
                        const potwierdzenie = confirm(`Ta rolka została już opublikowana. Czy na pewno chcesz usunąć ten wpis z historii?`);
                        if (!potwierdzenie) return;
                    } else {
                        const potwierdzenie = confirm(`Czy na pewno chcesz anulować publikację "${krotkiOpis}" i usunąć wideo z serwera?`);
                        if (!potwierdzenie) return;
                    }
                    
                    try {
                        const response = await fetch(`${SERVER_URL}/delete/${reel.id}`, { method: 'DELETE' });
                        if (response.ok) {
                            fetchCalendarData();
                        } else {
                            alert("Wystąpił błąd po stronie serwera.");
                        }
                    } catch (error) {
                        alert("Brak połączenia z serwerem.");
                    }
                });
                
                dayCell.appendChild(divRolki);
            });
        });

        daysGrid.appendChild(dayCell);
    }
}