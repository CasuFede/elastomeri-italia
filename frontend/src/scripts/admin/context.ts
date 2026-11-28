import { createSvgIcon } from '../auth-utils';

export const SESSION_KEY = 'poliurea-admin-logged';

export const CATEGORIE_LAVORO: string[] = [
    'Coperture industriali',
    'Terrazzi e lastrici',
    'Pavimentazioni continue',
    'Impermeabilizzazioni',
];

export const STATI_PREVENTIVO: [string, string][] = [
    ['ricevuto', 'Ricevuto'],
    ['in_valutazione', 'In valutazione'],
    ['preventivo_inviato', 'Preventivo inviato'],
    ['in_lavorazione', 'In lavorazione'],
    ['completato', 'Completato'],
    ['annullato', 'Annullato'],
];

export interface PreventivoAdmin {
    id: number;
    data_richiesta?: string;
    nome: string;
    email?: string;
    telefono?: string;
    servizio?: string;
    messaggio?: string;
    stato?: string;
    note_cliente?: string;
    allegati?: Array<{ id: number; nome: string }>;
}

export const trashIcon = (cls = 'w-3.5 h-3.5') =>
    createSvgIcon(
        ['M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16'],
        cls
    );

export const keyIcon = (cls = 'w-3.5 h-3.5') =>
    createSvgIcon(
        ['M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z'],
        cls
    );

export const zoomIcon = (cls = 'w-3 h-3 text-white') =>
    createSvgIcon(['M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7'], cls);

export const downloadIcon = (cls = 'w-2 h-2') =>
    createSvgIcon(['M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4'], cls);

export const expandIcon = (cls = 'w-3.5 h-3.5') =>
    createSvgIcon(['M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4'], cls);

export const formattaData = (dataIso?: string): string => {
    if (!dataIso) return '-';
    const data = new Date(dataIso);
    if (Number.isNaN(data.getTime())) return '-';
    return data.toLocaleString('it-IT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export const popolaCellaData = (cella: HTMLElement, dataIso?: string): void => {
    cella.replaceChildren();
    if (!dataIso) {
        const dash = document.createElement('span');
        dash.className = 'text-zinc-500';
        dash.textContent = '-';
        cella.appendChild(dash);
        return;
    }
    const data = new Date(dataIso);
    if (Number.isNaN(data.getTime())) {
        const dash = document.createElement('span');
        dash.className = 'text-zinc-500';
        dash.textContent = '-';
        cella.appendChild(dash);
        return;
    }
    const spanData = document.createElement('span');
    spanData.className = 'block font-semibold text-zinc-200 text-xs';
    spanData.textContent = data.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: '2-digit' });
    const spanOra = document.createElement('span');
    spanOra.className = 'text-zinc-400 text-[11px] font-mono';
    spanOra.textContent = data.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    cella.append(spanData, spanOra);
};

export const creaCella = (contenuto: string | null | undefined, className = ''): HTMLTableCellElement => {
    const cella = document.createElement('td');
    cella.className = className;
    cella.textContent = contenuto ?? '-';
    return cella;
};

export interface DeleteConfirmOptions {
    tipo: 'preventivo' | 'lavoro' | 'cliente';
    id: number;
    titolo: string;
    target: string;
    dettagli: string;
    onConfirm: () => Promise<void>;
}

export interface AdminModals {
    scaricaAllegato: (prevId: number, allegatoId: number, nomeOriginale: string) => Promise<void>;
    apriFotoGrande: (prevId: number, allegatoId: number, nomeOriginale: string, nomeCliente?: string) => Promise<void>;
    apriEditorNote: (
        prev: PreventivoAdmin,
        noteInput: HTMLTextAreaElement,
        statoSelect: HTMLSelectElement,
        salvaStatoBtn: HTMLButtonElement
    ) => void;
    apriConfermaEliminazione: (opts: DeleteConfirmOptions) => void;
}

export function initAdminModals(): AdminModals {
    // 1. Modale Foto
    const photoDialog = document.getElementById('photo-dialog') as HTMLDialogElement | null;
    const photoViewer = document.getElementById('photo-viewer') as HTMLImageElement | null;
    const photoSubtitle = document.getElementById('photo-subtitle');
    const photoTitle = document.getElementById('photo-title');
    const photoLoading = document.getElementById('photo-loading');
    const downloadPhotoBtn = document.getElementById('download-photo-btn');
    let activePhotoData: { prevId: number; allegatoId: number; nome: string } | null = null;

    const scaricaAllegato = async (prevId: number, allegatoId: number, nomeOriginale: string) => {
        try {
            const risposta = await fetch(`/api/preventivi/${prevId}/allegati/${allegatoId}`);
            if (!risposta.ok) throw new Error(`HTTP ${risposta.status}`);
            const blob = await risposta.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = nomeOriginale || `preventivo-${prevId}-allegato-${allegatoId}.jpg`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
            console.error('Errore durante il download:', err);
            alert('Impossibile scaricare la foto.');
        }
    };

    const apriFotoGrande = async (
        prevId: number,
        allegatoId: number,
        nomeOriginale: string,
        nomeCliente?: string
    ) => {
        activePhotoData = { prevId, allegatoId, nome: nomeOriginale };
        if (photoSubtitle) photoSubtitle.textContent = `RICHIESTA #${prevId} · ${nomeCliente || 'CLIENTE'}`;
        if (photoTitle) photoTitle.textContent = nomeOriginale || 'Foto allegata';
        photoViewer?.classList.add('hidden');
        photoLoading?.classList.remove('hidden');
        photoDialog?.showModal();

        try {
            const risposta = await fetch(`/api/preventivi/${prevId}/allegati/${allegatoId}`);
            if (!risposta.ok) throw new Error(`HTTP ${risposta.status}`);
            const blob = await risposta.blob();
            if (photoViewer) {
                if (photoViewer.src && photoViewer.src.startsWith('blob:')) {
                    URL.revokeObjectURL(photoViewer.src);
                }
                photoViewer.src = URL.createObjectURL(blob);
                photoViewer.classList.remove('hidden');
            }
        } catch (error) {
            console.error('Errore durante il caricamento della foto:', error);
            alert('Impossibile aprire la foto allegata.');
            photoDialog?.close();
        } finally {
            photoLoading?.classList.add('hidden');
        }
    };

    document.getElementById('close-photo-btn')?.addEventListener('click', () => photoDialog?.close());
    downloadPhotoBtn?.addEventListener('click', () => {
        if (activePhotoData) {
            scaricaAllegato(activePhotoData.prevId, activePhotoData.allegatoId, activePhotoData.nome);
        }
    });
    photoDialog?.addEventListener('click', (evento) => {
        if (evento.target === photoDialog) photoDialog.close();
    });
    photoDialog?.addEventListener('close', () => {
        if (photoViewer?.src && photoViewer.src.startsWith('blob:')) {
            URL.revokeObjectURL(photoViewer.src);
        }
        photoViewer?.removeAttribute('src');
        activePhotoData = null;
    });

    // 2. Modale Note Fullscreen
    const notesDialog = document.getElementById('notes-dialog') as HTMLDialogElement | null;
    const notesKicker = document.getElementById('notes-kicker');
    const notesContextService = document.getElementById('notes-context-service');
    const notesContextDate = document.getElementById('notes-context-date');
    const notesFullscreenInput = document.getElementById('notes-fullscreen-input') as HTMLTextAreaElement | null;
    const notesCharCount = document.getElementById('notes-char-count');
    const notesFeedback = document.getElementById('notes-feedback');
    const saveNotesBtn = document.getElementById('save-notes-btn') as HTMLButtonElement | null;
    const cancelNotesBtn = document.getElementById('cancel-notes-btn');
    const closeNotesBtn = document.getElementById('close-notes-btn');
    const notesSendEmailCheck = document.getElementById('notes-send-email-check') as HTMLInputElement | null;

    let activeNotesContext: {
        prev: PreventivoAdmin;
        noteInput: HTMLTextAreaElement;
        statoSelect: HTMLSelectElement;
        salvaStatoBtn: HTMLButtonElement;
    } | null = null;

    const aggiornaConteggioNote = () => {
        if (!notesFullscreenInput || !notesCharCount) return;
        const len = (notesFullscreenInput.value || '').length;
        notesCharCount.textContent = `${len} / 1200`;
        notesCharCount.className = len >= 1150 ? 'text-red-400 font-bold' : 'text-zinc-500 font-mono';
    };

    notesFullscreenInput?.addEventListener('input', aggiornaConteggioNote);

    const apriEditorNote = (
        prev: PreventivoAdmin,
        noteInput: HTMLTextAreaElement,
        statoSelect: HTMLSelectElement,
        salvaStatoBtn: HTMLButtonElement
    ) => {
        activeNotesContext = { prev, noteInput, statoSelect, salvaStatoBtn };
        if (notesKicker) notesKicker.textContent = `RICHIESTA #${prev.id} · ${prev.nome ? prev.nome.toUpperCase() : 'CLIENTE'}`;
        if (notesContextService) notesContextService.textContent = `Servizio: ${prev.servizio || 'Non specificato'}`;
        if (notesContextDate) notesContextDate.textContent = `Ricevuto: ${formattaData(prev.data_richiesta)}`;
        if (notesFullscreenInput) notesFullscreenInput.value = noteInput.value || '';
        if (notesFeedback) notesFeedback.textContent = '';
        if (notesSendEmailCheck) notesSendEmailCheck.checked = true;
        aggiornaConteggioNote();
        notesDialog?.showModal();
        setTimeout(() => {
            if (!notesFullscreenInput) return;
            notesFullscreenInput.focus();
            notesFullscreenInput.selectionStart = notesFullscreenInput.selectionEnd = notesFullscreenInput.value.length;
        }, 60);
    };

    const salvaNoteFullscreen = async () => {
        if (!activeNotesContext || !notesFullscreenInput || !saveNotesBtn || !notesFeedback) return;
        const { prev, noteInput, statoSelect, salvaStatoBtn } = activeNotesContext;
        const nuovoTesto = notesFullscreenInput.value.trim();
        const sendEmail = notesSendEmailCheck ? notesSendEmailCheck.checked : true;

        saveNotesBtn.disabled = true;
        notesFeedback.textContent = 'Salvataggio in corso...';
        try {
            const risposta = await fetch(`/api/preventivi/${prev.id}/stato`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    stato: statoSelect.value,
                    note_cliente: nuovoTesto,
                    invia_email: sendEmail && !!nuovoTesto,
                }),
            });
            if (!risposta.ok) {
                const errJson = (await risposta.json().catch(() => ({}))) as { detail?: string };
                throw new Error(errJson.detail || `HTTP ${risposta.status}`);
            }
            const data = (await risposta.json()) as { email_inviata?: boolean };
            noteInput.value = nuovoTesto;
            prev.note_cliente = nuovoTesto;
            prev.stato = statoSelect.value;
            if (data.email_inviata) {
                salvaStatoBtn.textContent = 'Salvato & Email inviata!';
                salvaStatoBtn.className =
                    'w-full rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-md shadow-emerald-500/20 transition cursor-pointer';
                notesFeedback.textContent = 'Chiarimenti salvati ed email inviata con successo al cliente!';
            } else {
                salvaStatoBtn.textContent = 'Salvato';
                salvaStatoBtn.className =
                    'w-full rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500 transition cursor-pointer';
                notesFeedback.textContent = 'Modifiche salvate con successo.';
            }
            setTimeout(() => {
                salvaStatoBtn.textContent = 'Salva aggiornamento';
                salvaStatoBtn.className =
                    'w-full rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-sky-500 transition cursor-pointer text-center';
            }, 2500);
            setTimeout(() => {
                notesDialog?.close();
                activeNotesContext = null;
            }, 900);
        } catch (err) {
            notesFeedback.textContent = `Errore durante il salvataggio: ${err instanceof Error ? err.message : 'errore'}`;
        } finally {
            saveNotesBtn.disabled = false;
        }
    };

    saveNotesBtn?.addEventListener('click', salvaNoteFullscreen);
    cancelNotesBtn?.addEventListener('click', () => notesDialog?.close());
    closeNotesBtn?.addEventListener('click', () => notesDialog?.close());
    notesDialog?.addEventListener('click', (evento) => {
        if (evento.target === notesDialog) notesDialog.close();
    });
    notesFullscreenInput?.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            salvaNoteFullscreen();
        }
    });

    // 3. Modale Eliminazione Doppia Conferma
    const deleteDialog = document.getElementById('delete-confirm-dialog') as HTMLDialogElement | null;
    const deleteDialogTitle = document.getElementById('delete-dialog-title');
    const deleteDialogDesc = document.getElementById('delete-dialog-desc');
    const deleteDialogTarget = document.getElementById('delete-dialog-target');
    const deleteDialogDetails = document.getElementById('delete-dialog-details');
    const deleteConfirmCheckbox = document.getElementById('delete-confirm-checkbox') as HTMLInputElement | null;
    const deleteExecuteBtn = document.getElementById('delete-execute-btn') as HTMLButtonElement | null;
    const deleteCancelBtn = document.getElementById('delete-cancel-btn');
    const deleteDialogFeedback = document.getElementById('delete-dialog-feedback');
    let pendingDeleteAction: (() => Promise<void>) | null = null;

    const resetDeleteBtnLabel = () => {
        if (!deleteExecuteBtn) return;
        const label = document.createElement('span');
        label.textContent = 'Elimina definitivamente';
        deleteExecuteBtn.replaceChildren(trashIcon('w-4 h-4'), label);
    };

    const apriConfermaEliminazione = ({ tipo, id, titolo, target, dettagli, onConfirm }: DeleteConfirmOptions) => {
        pendingDeleteAction = onConfirm;
        if (deleteDialogTitle) deleteDialogTitle.textContent = titolo || 'Conferma eliminazione';
        if (deleteDialogDesc) {
            deleteDialogDesc.textContent =
                tipo === 'preventivo'
                    ? 'Questa operazione eliminerà definitivamente la richiesta di preventivo e tutti gli allegati e foto caricati.'
                    : tipo === 'lavoro'
                        ? 'Questa operazione eliminerà definitivamente il lavoro dalla pagina /lavori insieme a tutte le foto Prima, Dopo e ai video caricati.'
                        : "Questa operazione eliminerà definitivamente l'account cliente. L'utente non potrà più effettuare l'accesso all'Area Clienti.";
        }
        if (deleteDialogTarget) deleteDialogTarget.textContent = target || `#${id}`;
        if (deleteDialogDetails) deleteDialogDetails.textContent = dettagli || '';
        if (deleteConfirmCheckbox) deleteConfirmCheckbox.checked = false;
        if (deleteExecuteBtn) {
            deleteExecuteBtn.disabled = true;
            deleteExecuteBtn.className =
                'inline-flex items-center gap-2 rounded-xl bg-red-600/40 text-zinc-400 px-5 py-2.5 text-xs font-bold transition cursor-not-allowed';
            resetDeleteBtnLabel();
        }
        if (deleteDialogFeedback) {
            deleteDialogFeedback.classList.add('hidden');
            deleteDialogFeedback.textContent = '';
        }
        deleteDialog?.showModal();
    };

    deleteConfirmCheckbox?.addEventListener('change', () => {
        if (!deleteExecuteBtn) return;
        const isChecked = deleteConfirmCheckbox.checked;
        deleteExecuteBtn.disabled = !isChecked;
        deleteExecuteBtn.className = isChecked
            ? 'inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-600/25 px-5 py-2.5 text-xs font-bold transition cursor-pointer'
            : 'inline-flex items-center gap-2 rounded-xl bg-red-600/40 text-zinc-400 px-5 py-2.5 text-xs font-bold transition cursor-not-allowed';
    });

    deleteCancelBtn?.addEventListener('click', () => {
        deleteDialog?.close();
        pendingDeleteAction = null;
    });

    deleteDialog?.addEventListener('click', (e) => {
        if (e.target === deleteDialog) {
            deleteDialog.close();
            pendingDeleteAction = null;
        }
    });

    deleteExecuteBtn?.addEventListener('click', async () => {
        if (!pendingDeleteAction || !deleteConfirmCheckbox?.checked) return;
        deleteExecuteBtn.disabled = true;
        deleteExecuteBtn.textContent = 'Eliminazione in corso...';
        try {
            await pendingDeleteAction();
            deleteDialog?.close();
            pendingDeleteAction = null;
        } catch (err) {
            if (deleteDialogFeedback) {
                deleteDialogFeedback.textContent = `Errore durante l'eliminazione: ${
                    err instanceof Error ? err.message : 'errore'
                }`;
                deleteDialogFeedback.classList.remove('hidden');
            }
        } finally {
            deleteExecuteBtn.disabled = false;
            resetDeleteBtnLabel();
        }
    });

    return { scaricaAllegato, apriFotoGrande, apriEditorNote, apriConfermaEliminazione };
}
