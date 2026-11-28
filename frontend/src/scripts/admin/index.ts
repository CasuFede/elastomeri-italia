import { SESSION_KEY, initAdminModals } from './context';
import { initClientiModule } from './clienti';
import { initLavoriModule } from './lavori';
import { initPreventiviModule } from './preventivi';

const isLogged = sessionStorage.getItem(SESSION_KEY) === '1';
if (!isLogged) {
    window.location.replace('/accesso-preventivi');
}

window.addEventListener('pageshow', () => {
    if (sessionStorage.getItem(SESSION_KEY) !== '1') {
        window.location.replace('/accesso-preventivi');
    }
});

const logoutBtn = document.getElementById('logout-btn');
const adminTabs = document.getElementById('admin-tabs');
const adminSummary = document.getElementById('admin-summary');
const tabPreventivi = document.getElementById('tab-preventivi');
const tabLavori = document.getElementById('tab-lavori');
const tabClienti = document.getElementById('tab-clienti');
const tableSection = document.getElementById('table-section');
const worksSection = document.getElementById('works-section');
const clientsSection = document.getElementById('clients-section');

const modals = initAdminModals();
const lavoriModule = initLavoriModule(modals);
const clientiModule = initClientiModule(modals);

const mostraSchedaAdmin = (sezione: 'preventivi' | 'lavori' | 'clienti') => {
    const mostraLavori = sezione === 'lavori';
    const mostraClienti = sezione === 'clienti';
    tableSection?.classList.toggle('hidden', mostraLavori || mostraClienti);
    worksSection?.classList.toggle('hidden', !mostraLavori);
    clientsSection?.classList.toggle('hidden', !mostraClienti);
    tabPreventivi?.setAttribute('aria-selected', String(sezione === 'preventivi'));
    tabLavori?.setAttribute('aria-selected', String(mostraLavori));
    tabClienti?.setAttribute('aria-selected', String(mostraClienti));

    const classeAttiva = 'rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white';
    const classeInattiva =
        'rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-300 hover:border-zinc-700 hover:text-white transition';
    if (tabPreventivi) tabPreventivi.className = sezione === 'preventivi' ? classeAttiva : classeInattiva;
    if (tabLavori) tabLavori.className = mostraLavori ? classeAttiva : classeInattiva;
    if (tabClienti) tabClienti.className = mostraClienti ? classeAttiva : classeInattiva;

    if (mostraLavori) lavoriModule.caricaLavori();
    if (mostraClienti) clientiModule.caricaClienti();
};

const preventiviModule = initPreventiviModule(modals, () => mostraSchedaAdmin('preventivi'));

tabPreventivi?.addEventListener('click', () => mostraSchedaAdmin('preventivi'));
tabLavori?.addEventListener('click', () => mostraSchedaAdmin('lavori'));
tabClienti?.addEventListener('click', () => mostraSchedaAdmin('clienti'));

logoutBtn?.addEventListener('click', async () => {
    tableSection?.classList.add('hidden');
    worksSection?.classList.add('hidden');
    adminTabs?.classList.add('hidden');
    adminTabs?.classList.remove('flex');
    adminSummary?.classList.add('hidden');
    sessionStorage.removeItem(SESSION_KEY);
    preventiviModule.clearTable();
    lavoriModule.clearList();
    try {
        await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
        // Ignora errori di rete in logout
    }
    window.location.replace('/accesso-preventivi');
});

if (isLogged) {
    preventiviModule.caricaPreventivi();
}
