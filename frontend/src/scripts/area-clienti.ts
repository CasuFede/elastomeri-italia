import {
    PASSWORD_MIN_LENGTH,
    createSvgIcon,
    setupPasswordToggle,
    validatePasswordSecurity,
} from './auth-utils';

interface AllegatoCliente {
    id: number;
    nome: string;
}

interface PreventivoCliente {
    id: number;
    servizio?: string;
    data_richiesta: string;
    stato: string;
    stato_label?: string;
    note_cliente?: string;
    messaggio?: string;
    allegati?: AllegatoCliente[];
}

interface AreaClientiResponse {
    cliente: {
        nome: string;
        email: string;
        primo_accesso?: boolean;
    };
    dati: PreventivoCliente[];
}

const sessionKey = 'poliurea-client-logged';
const loginSection = document.getElementById('customer-login') as HTMLElement | null;
const dashboard = document.getElementById('customer-dashboard') as HTMLElement | null;
const loginForm = document.getElementById('customer-login-form') as HTMLFormElement | null;
const loginButton = document.getElementById('customer-login-button') as HTMLButtonElement | null;
const loginError = document.getElementById('customer-login-error') as HTMLElement | null;
const dashboardError = document.getElementById('customer-dashboard-error') as HTMLElement | null;
const requestsContainer = document.getElementById('customer-requests') as HTMLElement | null;
const photoDialog = document.getElementById('customer-photo-dialog') as HTMLDialogElement | null;
const photoViewer = document.getElementById('customer-photo-viewer') as HTMLImageElement | null;
const photoSubtitle = document.getElementById('customer-photo-subtitle') as HTMLElement | null;
const photoTitle = document.getElementById('customer-photo-title') as HTMLElement | null;
const photoLoading = document.getElementById('customer-photo-loading') as HTMLElement | null;
const downloadPhotoBtn = document.getElementById('customer-download-photo-btn') as HTMLButtonElement | null;
let activePhotoData: { prevId: number; allegatoId: number; nome: string } | null = null;

const firstAccessDialog = document.getElementById('first-access-dialog') as HTMLDialogElement | null;
const firstAccessForm = document.getElementById('first-access-form') as HTMLFormElement | null;
const firstAccessPwd = document.getElementById('first-access-password') as HTMLInputElement | null;
const firstAccessConfirm = document.getElementById('first-access-confirm') as HTMLInputElement | null;
const firstAccessSubmit = document.getElementById('first-access-submit') as HTMLButtonElement | null;
const firstAccessError = document.getElementById('first-access-error') as HTMLElement | null;
const firstAccessSuccess = document.getElementById('first-access-success') as HTMLElement | null;

const scaricaAllegatoCliente = async (prevId: number, allegatoId: number, nomeOriginale: string) => {
    try {
        const risposta = await fetch(`/api/area-clienti/preventivi/${prevId}/allegati/${allegatoId}`);
        if (!risposta.ok) throw new Error(`HTTP ${risposta.status}`);
        const blob = await risposta.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nomeOriginale || `foto-richiesta-${prevId}.jpg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
        console.error('Errore durante il download:', err);
        alert('Impossibile scaricare la foto.');
    }
};

const apriFotoGrandeCliente = async (
    prevId: number,
    allegatoId: number,
    nomeOriginale: string,
    servizio?: string
) => {
    activePhotoData = { prevId, allegatoId, nome: nomeOriginale };
    if (photoSubtitle) photoSubtitle.textContent = `RICHIESTA #${prevId} · ${servizio || 'INTERVENTO'}`;
    if (photoTitle) photoTitle.textContent = nomeOriginale || 'Foto allegata';
    if (photoViewer) photoViewer.classList.add('hidden');
    if (photoLoading) {
        photoLoading.textContent = 'Caricamento foto in corso...';
        photoLoading.classList.remove('hidden');
    }
    photoDialog?.showModal();

    try {
        const risposta = await fetch(`/api/area-clienti/preventivi/${prevId}/allegati/${allegatoId}`);
        if (!risposta.ok) throw new Error(`HTTP ${risposta.status}`);
        const blob = await risposta.blob();
        if (photoViewer) {
            if (photoViewer.src && photoViewer.src.startsWith('blob:')) {
                URL.revokeObjectURL(photoViewer.src);
            }
            photoViewer.src = URL.createObjectURL(blob);
            photoViewer.onload = () => {
                if (photoLoading) photoLoading.classList.add('hidden');
                photoViewer.classList.remove('hidden');
            };
        }
    } catch {
        if (photoLoading) photoLoading.textContent = 'Errore nel caricamento della foto.';
    }
};

const chiudiFotoDialog = () => {
    photoDialog?.close();
    if (photoViewer?.src && photoViewer.src.startsWith('blob:')) {
        URL.revokeObjectURL(photoViewer.src);
        photoViewer.src = '';
    }
};

document.getElementById('customer-close-photo-btn')?.addEventListener('click', chiudiFotoDialog);

photoDialog?.addEventListener('click', (e) => {
    const rect = photoDialog.getBoundingClientRect();
    if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
    ) {
        chiudiFotoDialog();
    }
});

downloadPhotoBtn?.addEventListener('click', () => {
    if (activePhotoData) {
        scaricaAllegatoCliente(activePhotoData.prevId, activePhotoData.allegatoId, activePhotoData.nome);
    }
});

const stati: Record<string, { label: string; progress: number }> = {
    ricevuto: { label: 'Ricevuto', progress: 15 },
    in_valutazione: { label: 'In valutazione', progress: 35 },
    preventivo_inviato: { label: 'Preventivo inviato', progress: 58 },
    in_lavorazione: { label: 'In lavorazione', progress: 82 },
    completato: { label: 'Completato', progress: 100 },
    annullato: { label: 'Annullato', progress: 0 },
};

const badgeStyles: Record<string, string> = {
    ricevuto: 'bg-sky-500/15 border-sky-500/30 text-sky-400',
    in_valutazione: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
    preventivo_inviato: 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400',
    in_lavorazione: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400',
    completato: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
    annullato: 'bg-zinc-800 border-zinc-700 text-zinc-400',
};

const mostraErroreAccesso = (messaggio: string) => {
    if (!loginError) return;
    loginError.textContent = messaggio;
    loginError.hidden = false;
};

function updateRequirement(el: HTMLElement | null, valid: boolean) {
    if (!el) return;
    const icon = el.querySelector('.req-icon');
    if (valid) {
        el.classList.remove('text-red-400');
        el.classList.add('text-emerald-400');
        if (icon) icon.textContent = '✓';
    } else {
        el.classList.remove('text-emerald-400');
        el.classList.add('text-red-400');
        if (icon) icon.textContent = '✕';
    }
}

function validateFirstAccessPassword() {
    const pwd = firstAccessPwd ? firstAccessPwd.value : '';
    const confirm = firstAccessConfirm ? firstAccessConfirm.value : '';
    const res = validatePasswordSecurity(pwd, confirm, PASSWORD_MIN_LENGTH);

    updateRequirement(document.getElementById('req-len'), res.minLength);
    updateRequirement(document.getElementById('req-upper'), res.hasUpper);
    updateRequirement(document.getElementById('req-lower'), res.hasLower);
    updateRequirement(document.getElementById('req-num'), res.hasNumber);
    updateRequirement(document.getElementById('req-match'), Boolean(res.matchesConfirm));
}

const mostraRichieste = (risposta: AreaClientiResponse) => {
    const nameEl = document.getElementById('customer-name');
    const emailEl = document.getElementById('customer-email-label');
    if (nameEl) nameEl.textContent = risposta.cliente.nome;
    if (emailEl) emailEl.textContent = risposta.cliente.email;

    const totalPreventivi = risposta.dati.length;
    const totalAllegati = risposta.dati.reduce((tot, p) => tot + (p.allegati ? p.allegati.length : 0), 0);
    const primoStato =
        totalPreventivi > 0
            ? stati[risposta.dati[0].stato]?.label || risposta.dati[0].stato_label || risposta.dati[0].stato
            : '-';

    const statPrevEl = document.getElementById('stat-preventivi-totali');
    const statStatoEl = document.getElementById('stat-ultimo-stato');
    const statAllegatiEl = document.getElementById('stat-allegati-totali');
    if (statPrevEl) statPrevEl.textContent = String(totalPreventivi);
    if (statStatoEl) statStatoEl.textContent = primoStato;
    if (statAllegatiEl) statAllegatiEl.textContent = String(totalAllegati);

    if (risposta.cliente?.primo_accesso) {
        validateFirstAccessPassword();
        firstAccessDialog?.showModal();
    }

    if (!requestsContainer) return;
    requestsContainer.replaceChildren();
    if (!risposta.dati.length) {
        const vuoto = document.createElement('div');
        vuoto.className = 'col-span-full rounded-2xl border border-zinc-800 bg-zinc-900/60 p-10 text-center text-zinc-400';
        const emptyIcon = createSvgIcon(
            ['M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'],
            'w-10 h-10 text-zinc-600 mx-auto mb-3',
            '1.5'
        );
        const emptyTitle = document.createElement('p');
        emptyTitle.className = 'font-medium text-white text-base mb-1';
        emptyTitle.textContent = 'Nessun preventivo associato';
        const emptySub = document.createElement('p');
        emptySub.className = 'text-xs text-zinc-400';
        emptySub.textContent = 'Non risultano ancora preventivi associati a questo indirizzo email.';
        vuoto.append(emptyIcon, emptyTitle, emptySub);
        requestsContainer.appendChild(vuoto);
    }

    risposta.dati.forEach((preventivo) => {
        const stato = stati[preventivo.stato] || stati.ricevuto;
        const card = document.createElement('article');
        card.className =
            'rounded-2xl border border-zinc-800 bg-zinc-900/90 p-6 sm:p-7 shadow-xl hover:border-zinc-700 transition flex flex-col justify-between gap-5 relative overflow-hidden';

        const topHeader = document.createElement('div');
        topHeader.className = 'flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-zinc-800/80';

        const titleBlock = document.createElement('div');
        titleBlock.className = 'min-w-0 flex-1';

        const kicker = document.createElement('p');
        kicker.className = 'text-[11px] font-bold uppercase tracking-wider text-sky-400 mb-1';
        kicker.textContent = `RICHIESTA #${preventivo.id}`;

        const serviceTitle = document.createElement('h3');
        serviceTitle.className = 'text-lg sm:text-xl font-bold text-white leading-snug';
        serviceTitle.textContent = preventivo.servizio || 'Richiesta di intervento';

        const reqDate = document.createElement('p');
        reqDate.className = 'text-xs text-zinc-400 mt-1 flex items-center gap-1.5';
        const formattedDate = new Date(preventivo.data_richiesta).toLocaleDateString('it-IT', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
        });
        const calIcon = createSvgIcon(
            ['M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z'],
            'w-3.5 h-3.5 text-zinc-500'
        );
        const reqDateSpan = document.createElement('span');
        reqDateSpan.textContent = formattedDate;
        reqDate.append(calIcon, reqDateSpan);

        titleBlock.append(kicker, serviceTitle, reqDate);

        const badge = document.createElement('span');
        badge.className = `rounded-lg border px-3 py-1 text-xs font-bold shrink-0 shadow-sm ${
            badgeStyles[preventivo.stato] || badgeStyles.ricevuto
        }`;
        badge.textContent = preventivo.stato_label || stato.label;

        topHeader.append(titleBlock, badge);
        card.appendChild(topHeader);

        const progressBox = document.createElement('div');
        progressBox.className = 'w-full';
        const progressLabelRow = document.createElement('div');
        progressLabelRow.className = 'flex justify-between text-xs font-medium text-zinc-400 mb-1.5';
        const progressLeft = document.createElement('span');
        progressLeft.append('Avanzamento: ');
        const progressStrong = document.createElement('strong');
        progressStrong.className = 'text-white font-semibold';
        progressStrong.textContent = stato.label;
        progressLeft.appendChild(progressStrong);
        const progressRight = document.createElement('span');
        progressRight.textContent = `${stato.progress}%`;
        progressLabelRow.append(progressLeft, progressRight);

        const progressBar = document.createElement('div');
        progressBar.className = 'h-2 w-full rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden';
        const progressFill = document.createElement('div');
        progressFill.className = 'h-full bg-sky-500 rounded-full transition-all duration-500';
        progressFill.style.width = `${stato.progress}%`;
        progressBar.appendChild(progressFill);
        progressBox.append(progressLabelRow, progressBar);
        card.appendChild(progressBox);

        if (preventivo.note_cliente) {
            const noteBox = document.createElement('div');
            noteBox.className = 'rounded-xl border border-sky-500/30 bg-sky-950/20 p-4 text-xs space-y-1.5';

            const noteHeader = document.createElement('div');
            noteHeader.className = 'flex items-center gap-2 text-sky-400 font-bold uppercase tracking-wider text-[11px]';
            const infoIcon = createSvgIcon(
                ['M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'],
                'w-4 h-4 text-sky-400 shrink-0'
            );
            const noteHeaderLabel = document.createElement('span');
            noteHeaderLabel.textContent = 'Cosa serve da te / Istruzioni';
            noteHeader.append(infoIcon, noteHeaderLabel);

            const noteText = document.createElement('p');
            noteText.className = 'text-zinc-200 whitespace-pre-wrap leading-relaxed pl-6';
            noteText.textContent = preventivo.note_cliente;

            noteBox.append(noteHeader, noteText);
            card.appendChild(noteBox);
        } else {
            const emptyNote = document.createElement('div');
            emptyNote.className =
                'rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-3.5 text-xs text-zinc-400 flex items-center gap-2';
            const checkIcon = createSvgIcon(['M5 13l4 4L19 7'], 'w-4 h-4 text-emerald-400 shrink-0');
            const emptyNoteSpan = document.createElement('span');
            emptyNoteSpan.textContent = 'Nessun documento o chiarimento aggiuntivo richiesto al momento.';
            emptyNote.append(checkIcon, emptyNoteSpan);
            card.appendChild(emptyNote);
        }

        if (preventivo.messaggio) {
            const detailsBox = document.createElement('div');
            detailsBox.className = 'rounded-xl border border-zinc-800/70 bg-zinc-950/40 p-4 text-xs space-y-1.5';
            const detailsLabel = document.createElement('p');
            detailsLabel.className = 'text-[11px] font-bold uppercase tracking-wider text-zinc-400';
            detailsLabel.textContent = 'Dettagli dell’intervento';
            const detailsContent = document.createElement('div');
            detailsContent.className = 'text-zinc-300 whitespace-pre-wrap leading-relaxed';
            detailsContent.textContent = preventivo.messaggio;
            detailsBox.append(detailsLabel, detailsContent);
            card.appendChild(detailsBox);
        }

        if (preventivo.allegati && preventivo.allegati.length) {
            const allegatiBox = document.createElement('div');
            allegatiBox.className = 'pt-3 border-t border-zinc-800/80 space-y-2.5';

            const allegatiHeader = document.createElement('div');
            allegatiHeader.className = 'flex items-center justify-between text-xs';

            const allegatiTitle = document.createElement('p');
            allegatiTitle.className = 'text-[11px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5';
            const photoIcon = createSvgIcon(
                ['M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z'],
                'w-3.5 h-3.5 text-sky-400'
            );
            const allegatiTitleSpan = document.createElement('span');
            allegatiTitleSpan.textContent = `Foto allegate all'intervento (${preventivo.allegati.length})`;
            allegatiTitle.append(photoIcon, allegatiTitleSpan);

            const allegatiHint = document.createElement('span');
            allegatiHint.className = 'text-[11px] text-zinc-500 hidden sm:inline';
            allegatiHint.textContent = 'Clicca per ingrandire';

            allegatiHeader.append(allegatiTitle, allegatiHint);

            const allegatiGrid = document.createElement('div');
            allegatiGrid.className = 'grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1';

            preventivo.allegati.forEach((allegato) => {
                const thumbCard = document.createElement('div');
                thumbCard.className =
                    'group relative rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden hover:border-sky-500/50 transition-all duration-200 shadow-md flex flex-col';

                const imgWrap = document.createElement('div');
                imgWrap.className = 'relative w-full aspect-[4/3] overflow-hidden bg-zinc-900 cursor-pointer';
                imgWrap.setAttribute('role', 'button');
                imgWrap.setAttribute('tabindex', '0');
                imgWrap.setAttribute('aria-label', `Ingrandisci foto ${allegato.nome}`);

                const img = document.createElement('img');
                img.src = `/api/area-clienti/preventivi/${preventivo.id}/allegati/${allegato.id}`;
                img.alt = allegato.nome;
                img.className = 'w-full h-full object-cover group-hover:scale-105 transition-transform duration-300';
                img.loading = 'lazy';

                const zoomOverlay = document.createElement('div');
                zoomOverlay.className =
                    'absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition duration-200';
                const zoomPill = document.createElement('span');
                zoomPill.className = 'rounded-full bg-black/70 p-2 text-sky-400 border border-sky-400/30 shadow-lg';
                zoomPill.appendChild(
                    createSvgIcon(['M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7'], 'w-4 h-4')
                );
                zoomOverlay.appendChild(zoomPill);

                imgWrap.append(img, zoomOverlay);
                imgWrap.addEventListener('click', () => {
                    apriFotoGrandeCliente(preventivo.id, allegato.id, allegato.nome, preventivo.servizio);
                });
                imgWrap.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        apriFotoGrandeCliente(preventivo.id, allegato.id, allegato.nome, preventivo.servizio);
                    }
                });

                const footer = document.createElement('div');
                footer.className = 'p-2 flex items-center justify-between gap-1.5 border-t border-zinc-800/80 bg-zinc-900/70';

                const nomeLabel = document.createElement('span');
                nomeLabel.className = 'text-[11px] text-zinc-300 truncate font-medium';
                nomeLabel.title = allegato.nome;
                nomeLabel.textContent = allegato.nome;

                const downloadBtn = document.createElement('button');
                downloadBtn.type = 'button';
                downloadBtn.className =
                    'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-sky-500 hover:text-white text-zinc-300 text-[10px] font-semibold transition shrink-0 cursor-pointer border border-zinc-700/80 shadow-sm';
                downloadBtn.title = `Scarica ${allegato.nome}`;
                const dlIcon = createSvgIcon(
                    ['M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4'],
                    'w-3 h-3'
                );
                const dlLabel = document.createElement('span');
                dlLabel.className = 'hidden sm:inline';
                dlLabel.textContent = 'Scarica';
                downloadBtn.append(dlIcon, dlLabel);
                downloadBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    scaricaAllegatoCliente(preventivo.id, allegato.id, allegato.nome);
                });

                footer.append(nomeLabel, downloadBtn);
                thumbCard.append(imgWrap, footer);
                allegatiGrid.appendChild(thumbCard);
            });

            allegatiBox.append(allegatiHeader, allegatiGrid);
            card.appendChild(allegatiBox);
        }

        requestsContainer.appendChild(card);
    });

    if (loginSection) loginSection.hidden = true;
    if (dashboard) dashboard.hidden = false;
};

const caricaAreaCliente = async () => {
    try {
        const risposta = await fetch('/api/area-clienti');
        if (risposta.status === 401) {
            sessionStorage.removeItem(sessionKey);
            if (loginSection) loginSection.hidden = false;
            if (dashboard) dashboard.hidden = true;
            mostraErroreAccesso('Credenziali non valide o sessione scaduta.');
            return;
        }
        if (!risposta.ok) throw new Error(`Errore del server (HTTP ${risposta.status}).`);
        mostraRichieste((await risposta.json()) as AreaClientiResponse);
    } catch (errore) {
        if (dashboardError) {
            dashboardError.textContent =
                errore instanceof Error ? errore.message : 'Impossibile caricare i tuoi dati. Verifica la connessione.';
            dashboardError.hidden = false;
        }
    }
};

loginForm?.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const emailInput = document.getElementById('customer-email') as HTMLInputElement | null;
    const pwdInput = document.getElementById('customer-password') as HTMLInputElement | null;
    if (!emailInput || !pwdInput || !loginButton || !loginError) return;
    const email = emailInput.value.trim().toLowerCase();
    const password = pwdInput.value;
    loginButton.disabled = true;
    loginButton.textContent = 'Verifica accesso...';
    loginError.hidden = true;
    try {
        const risposta = await fetch('/api/auth/cliente/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });
        if (risposta.status === 401) throw new Error('Email o password non corrette.');
        if (!risposta.ok) {
            const err = (await risposta.json().catch(() => ({}))) as { detail?: string };
            throw new Error(err.detail || `Errore del server (HTTP ${risposta.status}).`);
        }
        sessionStorage.setItem(sessionKey, '1');
        await caricaAreaCliente();
    } catch (errore) {
        sessionStorage.removeItem(sessionKey);
        mostraErroreAccesso(errore instanceof Error ? errore.message : 'Impossibile accedere. Riprova tra poco.');
    } finally {
        loginButton.disabled = false;
        loginButton.textContent = 'Accedi';
    }
});

document.getElementById('customer-logout')?.addEventListener('click', async () => {
    sessionStorage.removeItem(sessionKey);
    if (dashboard) dashboard.hidden = true;
    loginForm?.reset();
    if (loginSection) loginSection.hidden = false;
    try {
        await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
        // Ignora errori di rete in logout
    }
});

document.getElementById('customer-refresh-btn')?.addEventListener('click', async () => {
    const btn = document.getElementById('customer-refresh-btn');
    const svg = btn?.querySelector('svg');
    btn?.classList.add('opacity-70', 'pointer-events-none');
    svg?.classList.add('animate-spin');
    try {
        await caricaAreaCliente();
    } finally {
        setTimeout(() => {
            btn?.classList.remove('opacity-70', 'pointer-events-none');
            svg?.classList.remove('animate-spin');
        }, 300);
    }
});

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && sessionStorage.getItem(sessionKey) === '1') {
        caricaAreaCliente();
    }
});

// Gestione Recupero Password
const loginBoxNormal = document.getElementById('login-box-normal');
const loginBoxLost = document.getElementById('login-box-lost');
const btnShowLost = document.getElementById('btn-show-lost-password');
const btnBackToLogin = document.getElementById('btn-back-to-login');
const lostForm = document.getElementById('customer-lost-form') as HTMLFormElement | null;
const lostEmail = document.getElementById('lost-email') as HTMLInputElement | null;
const lostSubmit = document.getElementById('lost-submit-button') as HTMLButtonElement | null;
const lostFeedback = document.getElementById('lost-feedback') as HTMLElement | null;

btnShowLost?.addEventListener('click', () => {
    loginBoxNormal?.classList.add('hidden');
    loginBoxLost?.classList.remove('hidden');
    if (loginError) loginError.hidden = true;
    if (lostFeedback) lostFeedback.hidden = true;
    const currentEmail = (document.getElementById('customer-email') as HTMLInputElement | null)?.value.trim() || '';
    if (currentEmail && lostEmail) lostEmail.value = currentEmail;
    lostEmail?.focus();
});

btnBackToLogin?.addEventListener('click', () => {
    loginBoxLost?.classList.add('hidden');
    loginBoxNormal?.classList.remove('hidden');
    if (lostFeedback) lostFeedback.hidden = true;
});

lostForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!lostEmail || !lostSubmit || !lostFeedback) return;
    const email = lostEmail.value.trim().toLowerCase();
    lostSubmit.disabled = true;
    lostSubmit.textContent = 'Invio link di ripristino...';
    lostFeedback.hidden = true;
    try {
        const res = await fetch('/api/auth/cliente/lost-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
        });
        const data = (await res.json().catch(() => ({}))) as { detail?: string; message?: string };
        if (!res.ok) throw new Error(data.detail || `Errore del server (HTTP ${res.status})`);

        lostFeedback.className =
            'mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs font-medium text-emerald-400 leading-relaxed';
        lostFeedback.textContent = data.message || 'Richiesta di recupero inviata con successo.';
        lostFeedback.hidden = false;
        lostForm.reset();
    } catch (err) {
        lostFeedback.className =
            'mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs font-medium text-red-400 leading-relaxed';
        lostFeedback.textContent = err instanceof Error ? err.message : 'Impossibile inviare la richiesta. Riprova tra poco.';
        lostFeedback.hidden = false;
    } finally {
        lostSubmit.disabled = false;
        lostSubmit.textContent = 'Invia link di ripristino';
    }
});

// Toggle visibilità password tramite modulo condiviso auth-utils
setupPasswordToggle('customer-password', 'toggle-customer-password');
setupPasswordToggle('first-access-password', 'toggle-first-pwd');
setupPasswordToggle('first-access-confirm', 'toggle-first-confirm');

firstAccessPwd?.addEventListener('input', validateFirstAccessPassword);
firstAccessConfirm?.addEventListener('input', validateFirstAccessPassword);
validateFirstAccessPassword();

firstAccessDialog?.addEventListener('cancel', (e) => {
    e.preventDefault();
});

firstAccessForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!firstAccessPwd || !firstAccessConfirm || !firstAccessSubmit || !firstAccessError || !firstAccessSuccess) return;
    firstAccessError.hidden = true;
    firstAccessSuccess.hidden = true;

    const pwd = firstAccessPwd.value.trim();
    const confirm = firstAccessConfirm.value.trim();

    if (pwd !== confirm) {
        firstAccessError.textContent = 'Le due password inserite non coincidono.';
        firstAccessError.hidden = false;
        firstAccessConfirm.focus();
        return;
    }

    const check = validatePasswordSecurity(pwd, confirm, PASSWORD_MIN_LENGTH);
    if (!check.isValid) {
        firstAccessError.textContent = `La password non rispetta i requisiti di sicurezza (minimo ${PASSWORD_MIN_LENGTH} caratteri, maiuscola, minuscola e numero).`;
        firstAccessError.hidden = false;
        firstAccessPwd.focus();
        return;
    }

    firstAccessSubmit.disabled = true;
    firstAccessSubmit.textContent = 'Salvataggio nuova password...';

    try {
        const res = await fetch('/api/area-clienti/cambia-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: pwd }),
        });
        const data = (await res.json().catch(() => ({}))) as { detail?: string };
        if (!res.ok) throw new Error(data.detail || `Errore del server (HTTP ${res.status})`);

        firstAccessSuccess.textContent = 'Password aggiornata con successo! Accesso alla dashboard in corso...';
        firstAccessSuccess.hidden = false;

        setTimeout(() => {
            firstAccessDialog?.close();
            firstAccessForm.reset();
            validateFirstAccessPassword();
        }, 1000);
    } catch (err) {
        firstAccessError.textContent = err instanceof Error ? err.message : 'Impossibile aggiornare la password.';
        firstAccessError.hidden = false;
    } finally {
        firstAccessSubmit.disabled = false;
        firstAccessSubmit.textContent = 'Salva nuova password e continua';
    }
});

// Conferma Reset Password tramite token (?reset=...)
const confirmResetBox = document.getElementById('login-box-confirm-reset');
const confirmResetForm = document.getElementById('confirm-reset-form') as HTMLFormElement | null;
const confirmResetPwd = document.getElementById('confirm-reset-password') as HTMLInputElement | null;
const confirmResetRepeat = document.getElementById('confirm-reset-repeat') as HTMLInputElement | null;
const confirmResetSubmit = document.getElementById('confirm-reset-submit') as HTMLButtonElement | null;
const confirmResetFeedback = document.getElementById('confirm-reset-feedback') as HTMLElement | null;
const btnBackFromReset = document.getElementById('btn-back-from-reset');
const resetTokenFromUrl = new URLSearchParams(window.location.search).get('reset');

if (resetTokenFromUrl && confirmResetBox) {
    document.getElementById('login-box-default')?.classList.add('hidden');
    document.getElementById('login-box-normal')?.classList.add('hidden');
    document.getElementById('login-box-lost')?.classList.add('hidden');
    confirmResetBox.classList.remove('hidden');
    if (window.history?.replaceState) {
        window.history.replaceState({}, document.title, '/area-clienti');
    }
}

btnBackFromReset?.addEventListener('click', () => {
    confirmResetBox?.classList.add('hidden');
    document.getElementById('login-box-normal')?.classList.remove('hidden');
    document.getElementById('login-box-default')?.classList.remove('hidden');
});

confirmResetForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!confirmResetFeedback || !confirmResetPwd || !confirmResetRepeat || !confirmResetSubmit) return;
    confirmResetFeedback.hidden = true;
    const pwd = confirmResetPwd.value.trim();
    const rep = confirmResetRepeat.value.trim();
    if (pwd !== rep) {
        confirmResetFeedback.className =
            'mt-4 rounded-lg border border-red-500 bg-red-950 p-3 text-xs font-medium text-red-200';
        confirmResetFeedback.textContent = 'Le due password non coincidono.';
        confirmResetFeedback.hidden = false;
        return;
    }
    const check = validatePasswordSecurity(pwd, rep, PASSWORD_MIN_LENGTH);
    if (!check.isValid) {
        confirmResetFeedback.className =
            'mt-4 rounded-lg border border-red-500 bg-red-950 p-3 text-xs font-medium text-red-200';
        confirmResetFeedback.textContent = `La password deve avere almeno ${PASSWORD_MIN_LENGTH} caratteri, una maiuscola, una minuscola e un numero.`;
        confirmResetFeedback.hidden = false;
        return;
    }
    confirmResetSubmit.disabled = true;
    confirmResetSubmit.textContent = 'Salvataggio in corso...';
    try {
        const res = await fetch('/api/auth/cliente/confirm-reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: resetTokenFromUrl, password: pwd }),
        });
        const data = (await res.json().catch(() => ({}))) as { detail?: string; message?: string };
        if (!res.ok) throw new Error(data.detail || `Errore (HTTP ${res.status})`);
        sessionStorage.setItem(sessionKey, '1');
        confirmResetFeedback.className =
            'mt-4 rounded-lg border border-emerald-500 bg-emerald-950 p-3 text-xs font-medium text-emerald-200';
        confirmResetFeedback.textContent = data.message || 'Password aggiornata! Accesso in corso...';
        confirmResetFeedback.hidden = false;
        setTimeout(() => {
            confirmResetBox?.classList.add('hidden');
            document.getElementById('login-box-normal')?.classList.remove('hidden');
            caricaAreaCliente();
        }, 700);
    } catch (err) {
        confirmResetFeedback.className =
            'mt-4 rounded-lg border border-red-500 bg-red-950 p-3 text-xs font-medium text-red-200';
        confirmResetFeedback.textContent = err instanceof Error ? err.message : 'Link non valido o scaduto.';
        confirmResetFeedback.hidden = false;
    } finally {
        confirmResetSubmit.disabled = false;
        confirmResetSubmit.textContent = 'Salva nuova password e accedi';
    }
});

if (!resetTokenFromUrl && sessionStorage.getItem(sessionKey) === '1') {
    caricaAreaCliente();
}
