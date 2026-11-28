import {
    SESSION_KEY,
    STATI_PREVENTIVO,
    creaCella,
    downloadIcon,
    expandIcon,
    formattaData,
    popolaCellaData,
    trashIcon,
    zoomIcon,
    type AdminModals,
    type PreventivoAdmin,
} from './context';

export function initPreventiviModule(
    modals: AdminModals,
    onAuthenticatedReady: () => void
) {
    const adminApp = document.getElementById('admin-app');
    const adminTabs = document.getElementById('admin-tabs');
    const adminSummary = document.getElementById('admin-summary');
    const summaryTotal = document.getElementById('summary-total');
    const summaryAttachments = document.getElementById('summary-attachments');
    const summaryLatest = document.getElementById('summary-latest');
    const dashboardError = document.getElementById('dashboard-error');
    const tableBody = document.getElementById('table-body');
    const totalCount = document.getElementById('total-count');

    const caricaPreventivi = async () => {
        if (sessionStorage.getItem(SESSION_KEY) !== '1') {
            window.location.replace('/accesso-preventivi');
            return;
        }
        try {
            const response = await fetch('/api/preventivi');
            if (response.status === 401) {
                sessionStorage.removeItem(SESSION_KEY);
                window.location.replace('/accesso-preventivi?scaduta');
                return;
            }
            if (!response.ok) {
                throw new Error(`Il server ha risposto con errore HTTP ${response.status}.`);
            }
            const data = (await response.json()) as { dati?: PreventivoAdmin[] };
            if (!Array.isArray(data.dati)) {
                throw new Error('Formato della risposta API non valido.');
            }

            adminApp?.classList.remove('hidden');
            dashboardError?.classList.add('hidden');
            adminTabs?.classList.remove('hidden');
            adminTabs?.classList.add('flex');
            onAuthenticatedReady();

            if (totalCount) totalCount.textContent = String(data.dati.length);
            if (summaryTotal) summaryTotal.textContent = String(data.dati.length);
            if (summaryAttachments) {
                summaryAttachments.textContent = String(
                    data.dati.reduce(
                        (totale, preventivo) => totale + (Array.isArray(preventivo.allegati) ? preventivo.allegati.length : 0),
                        0
                    )
                );
            }
            if (summaryLatest) {
                summaryLatest.textContent = data.dati.length ? formattaData(data.dati[0].data_richiesta) : 'Nessuna';
            }
            adminSummary?.classList.remove('hidden');
            if (!tableBody) return;
            tableBody.replaceChildren();

            if (data.dati.length === 0) {
                const tr = document.createElement('tr');
                const cella = creaCella('Nessun preventivo ricevuto.', 'p-6 text-center text-zinc-400');
                cella.colSpan = 10;
                tr.appendChild(cella);
                tableBody.appendChild(tr);
                return;
            }

            data.dati.forEach((prev) => {
                const tr = document.createElement('tr');
                tr.className = 'group hover:bg-zinc-800/25 transition-colors';

                tr.appendChild(
                    creaCella(
                        `#${prev.id}`,
                        'p-3 w-12 min-w-[48px] font-mono font-bold text-sky-400 text-center align-top text-xs border-b border-zinc-800/80'
                    )
                );

                const dataCell = document.createElement('td');
                dataCell.className = 'p-3 w-20 min-w-[80px] text-xs align-top whitespace-nowrap border-b border-zinc-800/80';
                popolaCellaData(dataCell, prev.data_richiesta);
                tr.appendChild(dataCell);

                tr.appendChild(
                    creaCella(
                        prev.nome,
                        'p-3 w-28 min-w-[100px] font-semibold text-white align-top break-words leading-snug text-xs border-b border-zinc-800/80'
                    )
                );

                const contatti = document.createElement('td');
                contatti.className = 'p-3 w-40 min-w-[140px] align-top text-xs border-b border-zinc-800/80';
                const contattiWrap = document.createElement('div');
                contattiWrap.className = 'flex flex-col gap-1';
                if (prev.email) {
                    const email = document.createElement('a');
                    email.href = `mailto:${prev.email}`;
                    email.className = 'block text-sky-400 hover:text-sky-300 text-xs font-medium truncate max-w-[135px] leading-tight';
                    email.textContent = prev.email;
                    email.title = prev.email;
                    contattiWrap.appendChild(email);
                }
                const telefono = document.createElement('a');
                const telPulito = (prev.telefono || '').replace(/[^\d+]/g, '');
                telefono.href = telPulito ? `tel:${telPulito}` : '#';
                telefono.className = 'inline-block text-zinc-300 hover:text-sky-400 text-xs font-medium whitespace-nowrap';
                telefono.textContent = prev.telefono ?? '-';
                contattiWrap.appendChild(telefono);
                contatti.appendChild(contattiWrap);
                tr.appendChild(contatti);

                const servizio = document.createElement('td');
                servizio.className = 'p-3 w-32 min-w-[110px] align-top border-b border-zinc-800/80';
                const badge = document.createElement('span');
                badge.className =
                    'inline-block rounded-lg border border-sky-500/25 bg-sky-500/10 px-2 py-1 text-[11px] font-bold text-sky-400 leading-tight';
                badge.textContent = prev.servizio ?? '-';
                servizio.appendChild(badge);
                tr.appendChild(servizio);

                const messaggio = document.createElement('td');
                messaggio.className = 'p-3 min-w-[160px] max-w-[200px] align-top border-b border-zinc-800/80';
                const msgBox = document.createElement('div');
                msgBox.className =
                    'rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-2 text-xs text-zinc-300 whitespace-pre-wrap leading-relaxed shadow-inner max-h-24 overflow-y-auto';
                msgBox.textContent = prev.messaggio || 'Nessuna specifica o nota aggiuntiva.';
                msgBox.title = prev.messaggio || '';
                messaggio.appendChild(msgBox);
                tr.appendChild(messaggio);

                const foto = document.createElement('td');
                foto.className = 'p-3 w-20 min-w-[80px] align-top border-b border-zinc-800/80';
                const allegati = Array.isArray(prev.allegati) ? prev.allegati : [];
                if (allegati.length === 0) {
                    foto.className = 'p-3 w-20 min-w-[80px] align-top text-xs text-zinc-500 italic border-b border-zinc-800/80';
                    foto.textContent = 'Nessuna foto';
                } else {
                    const container = document.createElement('div');
                    container.className = 'flex flex-wrap items-center gap-1.5';

                    allegati.forEach((allegato) => {
                        const card = document.createElement('div');
                        card.className = 'group/thumb relative inline-block';

                        const btnThumb = document.createElement('button');
                        btnThumb.type = 'button';
                        btnThumb.className =
                            'block w-9 h-9 rounded-lg overflow-hidden border border-zinc-700 hover:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400 bg-zinc-950 transition-all shadow-md cursor-pointer relative';
                        btnThumb.title = `Clicca per ingrandire: ${allegato.nome}`;
                        btnThumb.setAttribute('aria-label', `Ingrandisci foto ${allegato.nome}`);

                        const img = document.createElement('img');
                        img.src = `/api/preventivi/${prev.id}/allegati/${allegato.id}`;
                        img.alt = allegato.nome;
                        img.className = 'w-full h-full object-cover group-hover/thumb:scale-110 transition duration-200';
                        img.loading = 'lazy';

                        const zoomBadge = document.createElement('span');
                        zoomBadge.className =
                            'absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center text-white text-xs transition duration-150';
                        zoomBadge.appendChild(zoomIcon('w-3 h-3 text-white'));

                        btnThumb.append(img, zoomBadge);
                        btnThumb.addEventListener('click', () => {
                            modals.apriFotoGrande(prev.id, allegato.id, allegato.nome, prev.nome);
                        });

                        const btnDownload = document.createElement('button');
                        btnDownload.type = 'button';
                        btnDownload.className =
                            'absolute -bottom-1 -right-1 bg-zinc-900 border border-zinc-700 hover:border-sky-400 hover:bg-sky-500 hover:text-white text-zinc-300 w-3.5 h-3.5 rounded flex items-center justify-center text-[8px] transition shadow cursor-pointer';
                        btnDownload.title = `Scarica ${allegato.nome}`;
                        btnDownload.setAttribute('aria-label', `Scarica foto ${allegato.nome}`);
                        btnDownload.appendChild(downloadIcon('w-2 h-2'));
                        btnDownload.addEventListener('click', (e) => {
                            e.stopPropagation();
                            modals.scaricaAllegato(prev.id, allegato.id, allegato.nome);
                        });

                        card.append(btnThumb, btnDownload);
                        container.appendChild(card);
                    });
                    foto.appendChild(container);
                }
                tr.appendChild(foto);

                const statoCella = document.createElement('td');
                statoCella.className = 'p-3 w-28 min-w-[115px] align-top border-b border-zinc-800/80';
                const statoSelect = document.createElement('select');
                statoSelect.className =
                    'w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2 text-xs text-white outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 cursor-pointer transition';
                statoSelect.setAttribute('aria-label', `Stato richiesta ${prev.id}`);
                STATI_PREVENTIVO.forEach(([valore, etichetta]) => {
                    const opzione = document.createElement('option');
                    opzione.value = valore;
                    opzione.textContent = etichetta;
                    statoSelect.appendChild(opzione);
                });
                statoSelect.value = prev.stato || 'ricevuto';

                const statoFeedback = document.createElement('div');
                statoFeedback.className =
                    'text-[10px] text-zinc-500 mt-1.5 transition-all duration-200 hidden font-semibold flex items-center gap-1';
                statoCella.append(statoSelect, statoFeedback);
                tr.appendChild(statoCella);

                const noteCella = document.createElement('td');
                noteCella.className = 'p-3 min-w-[160px] max-w-[200px] align-top border-b border-zinc-800/80';

                const noteBoxWrap = document.createElement('div');
                noteBoxWrap.className = 'relative group/note mb-2';

                const noteInput = document.createElement('textarea');
                noteInput.className =
                    'min-h-14 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2 pr-7 text-xs text-white placeholder-zinc-500 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 resize-y cursor-pointer transition hover:border-sky-500/60 leading-snug';
                noteInput.maxLength = 1200;
                noteInput.placeholder = 'Clicca per scrivere a schermo intero...';
                noteInput.setAttribute('aria-label', `Cosa serve al cliente per la richiesta ${prev.id}`);
                noteInput.title = 'Clicca per scrivere a schermo intero';
                noteInput.value = prev.note_cliente || '';

                let statoFeedbackTimer: number | null = null;
                statoSelect.addEventListener('change', async () => {
                    const nuovoStato = statoSelect.value;
                    const vecchioStato = prev.stato || 'ricevuto';
                    if (nuovoStato === vecchioStato) return;

                    if (statoFeedbackTimer !== null) window.clearTimeout(statoFeedbackTimer);
                    statoSelect.disabled = true;
                    statoSelect.classList.remove('border-emerald-500', 'border-red-500', 'border-zinc-700');
                    statoSelect.classList.add('border-amber-400');

                    statoFeedback.className =
                        'text-[10px] text-amber-400 mt-1.5 transition-all duration-200 flex items-center gap-1 font-semibold';
                    const dot = document.createElement('span');
                    dot.className = 'inline-block w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse';
                    const txt = document.createElement('span');
                    txt.textContent = 'Salvataggio...';
                    statoFeedback.replaceChildren(dot, txt);

                    try {
                        const risposta = await fetch(`/api/preventivi/${prev.id}/stato`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                stato: nuovoStato,
                                note_cliente: noteInput.value,
                                invia_email: false,
                            }),
                        });
                        if (!risposta.ok) {
                            const errData = (await risposta.json().catch(() => ({}))) as { detail?: string };
                            throw new Error(errData.detail || `HTTP ${risposta.status}`);
                        }
                        prev.stato = nuovoStato;
                        statoSelect.classList.remove('border-amber-400', 'border-zinc-700');
                        statoSelect.classList.add('border-emerald-500');
                        statoFeedback.className =
                            'text-[10px] text-emerald-400 mt-1.5 transition-all duration-200 flex items-center gap-1 font-semibold';
                        const okMark = document.createElement('span');
                        okMark.textContent = '✓';
                        const okTxt = document.createElement('span');
                        okTxt.textContent = 'Stato salvato!';
                        statoFeedback.replaceChildren(okMark, okTxt);

                        statoFeedbackTimer = window.setTimeout(() => {
                            statoSelect.classList.remove('border-emerald-500');
                            statoSelect.classList.add('border-zinc-700');
                            statoFeedback.className =
                                'text-[10px] text-zinc-500 mt-1.5 transition-all duration-200 hidden font-semibold flex items-center gap-1';
                            statoFeedback.replaceChildren();
                        }, 2500);
                    } catch (errore) {
                        statoSelect.value = vecchioStato;
                        statoSelect.classList.remove('border-amber-400');
                        statoSelect.classList.add('border-red-500');
                        statoFeedback.className =
                            'text-[10px] text-red-400 mt-1.5 transition-all duration-200 flex items-center gap-1 font-semibold';
                        statoFeedback.textContent = `Errore: ${errore instanceof Error ? errore.message : 'errore'}`;
                    } finally {
                        statoSelect.disabled = false;
                    }
                });

                const expandIconBtn = document.createElement('button');
                expandIconBtn.type = 'button';
                expandIconBtn.className =
                    'absolute top-1.5 right-1.5 p-1 text-zinc-400 hover:text-sky-400 hover:bg-zinc-800 rounded-md transition cursor-pointer';
                expandIconBtn.title = 'Scrivi a schermo intero';
                expandIconBtn.setAttribute('aria-label', 'Espandi a tutto schermo');
                expandIconBtn.appendChild(expandIcon('w-3.5 h-3.5'));

                const salvaStato = document.createElement('button');
                salvaStato.type = 'button';
                salvaStato.className =
                    'w-full rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-sky-500 transition cursor-pointer text-center';
                salvaStato.textContent = 'Salva aggiornamento';

                noteInput.addEventListener('click', () => {
                    modals.apriEditorNote(prev, noteInput, statoSelect, salvaStato);
                });
                expandIconBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    modals.apriEditorNote(prev, noteInput, statoSelect, salvaStato);
                });

                noteBoxWrap.append(noteInput, expandIconBtn);

                salvaStato.addEventListener('click', async () => {
                    salvaStato.disabled = true;
                    const nuovoTesto = noteInput.value.trim();
                    const noteModificate = nuovoTesto !== (prev.note_cliente || '').trim();
                    try {
                        const risposta = await fetch(`/api/preventivi/${prev.id}/stato`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                stato: statoSelect.value,
                                note_cliente: noteInput.value,
                                invia_email: noteModificate && !!nuovoTesto,
                            }),
                        });
                        if (!risposta.ok) {
                            const err = (await risposta.json().catch(() => ({}))) as { detail?: string };
                            throw new Error(err.detail || `HTTP ${risposta.status}`);
                        }
                        const resJson = (await risposta.json()) as { email_inviata?: boolean };
                        prev.note_cliente = noteInput.value;
                        prev.stato = statoSelect.value;
                        if (resJson.email_inviata) {
                            salvaStato.textContent = 'Salvato & Email inviata!';
                            salvaStato.className =
                                'w-full rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-md shadow-emerald-500/20 transition cursor-pointer text-center';
                        } else {
                            salvaStato.textContent = 'Salvato';
                            salvaStato.className =
                                'w-full rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-sky-500 transition cursor-pointer text-center';
                        }
                        setTimeout(() => {
                            salvaStato.textContent = 'Salva aggiornamento';
                            salvaStato.className =
                                'w-full rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-sky-500 transition cursor-pointer text-center';
                        }, 2500);
                    } catch (errore) {
                        salvaStato.textContent = 'Errore';
                        if (dashboardError) {
                            dashboardError.textContent = `Aggiornamento non salvato: ${
                                errore instanceof Error ? errore.message : 'errore'
                            }`;
                            dashboardError.classList.remove('hidden');
                        }
                    } finally {
                        salvaStato.disabled = false;
                    }
                });
                noteCella.append(noteBoxWrap, salvaStato);
                tr.appendChild(noteCella);

                const azioniCella = document.createElement('td');
                azioniCella.className = 'p-3 w-20 min-w-[76px] text-center align-top border-b border-zinc-800/80';

                const btnEliminaPrev = document.createElement('button');
                btnEliminaPrev.type = 'button';
                btnEliminaPrev.className =
                    'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/25 bg-red-500/10 hover:bg-red-500/25 hover:border-red-500/50 text-red-400 text-xs font-semibold transition cursor-pointer shadow-sm';
                btnEliminaPrev.title = `Elimina richiesta #${prev.id}`;
                btnEliminaPrev.setAttribute('aria-label', `Elimina richiesta #${prev.id}`);
                const delTxt = document.createElement('span');
                delTxt.textContent = 'Elimina';
                btnEliminaPrev.append(trashIcon(), delTxt);

                btnEliminaPrev.addEventListener('click', () => {
                    const fotoCount = Array.isArray(prev.allegati) ? prev.allegati.length : 0;
                    modals.apriConfermaEliminazione({
                        tipo: 'preventivo',
                        id: prev.id,
                        titolo: `Elimina Richiesta #${prev.id}`,
                        target: `#${prev.id} · ${prev.nome}`,
                        dettagli: `Email: ${prev.email || '-'} · Servizio: ${prev.servizio || '-'}${
                            fotoCount ? ` · ${fotoCount} file/foto correlati` : ''
                        }`,
                        onConfirm: async () => {
                            const res = await fetch(`/api/preventivi/${prev.id}`, { method: 'DELETE' });
                            if (!res.ok) {
                                const err = (await res.json().catch(() => ({}))) as { detail?: string };
                                throw new Error(err.detail || `HTTP ${res.status}`);
                            }
                            await caricaPreventivi();
                        },
                    });
                });

                azioniCella.appendChild(btnEliminaPrev);
                tr.appendChild(azioniCella);
                tableBody.appendChild(tr);
            });
        } catch (error) {
            console.error('Errore fetch:', error);
            if (dashboardError) {
                dashboardError.textContent =
                    error instanceof Error
                        ? error.message
                        : 'Errore durante il caricamento dei dati. Verifica la connessione e riprova.';
                dashboardError.classList.remove('hidden');
            }
        }
    };

    const clearTable = () => {
        tableBody?.replaceChildren();
    };

    return { caricaPreventivi, clearTable };
}
