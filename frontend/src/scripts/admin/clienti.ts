import {
    PASSWORD_MIN_LENGTH,
    createEyeIcon,
    generateRandomPassword,
    validatePasswordSecurity,
} from '../auth-utils';
import { keyIcon, trashIcon, type AdminModals } from './context';

interface ClienteItem {
    id: number;
    nome: string;
    email: string;
    preventivi: number;
}

export function initClientiModule(modals: AdminModals) {
    const clientForm = document.getElementById('client-form') as HTMLFormElement | null;
    const clientSubmit = document.getElementById('client-submit') as HTMLButtonElement | null;
    const clientFeedback = document.getElementById('client-feedback');
    const clientsList = document.getElementById('clients-list');
    const clientPwdInput = document.getElementById('admin-client-password') as HTMLInputElement | null;
    const btnGenPwd = document.getElementById('btn-generate-client-pwd');
    const btnCopyPwd = document.getElementById('btn-copy-client-pwd');
    const copyPwdLabel = document.getElementById('copy-pwd-label');
    const btnTogglePwdVis = document.getElementById('btn-toggle-client-pwd-vis');

    const mostraFeedbackClienti = (messaggio: string, errore = false) => {
        if (!clientFeedback) return;
        clientFeedback.textContent = messaggio;
        clientFeedback.className = errore ? 'text-xs text-red-400' : 'text-xs text-sky-400';
    };

    const impostaNuovaPasswordRandom = () => {
        if (clientPwdInput) {
            clientPwdInput.value = generateRandomPassword(14);
        }
    };

    btnGenPwd?.addEventListener('click', () => {
        impostaNuovaPasswordRandom();
        clientPwdInput?.focus();
    });

    btnCopyPwd?.addEventListener('click', async () => {
        if (!clientPwdInput?.value) return;
        try {
            await navigator.clipboard.writeText(clientPwdInput.value);
            if (copyPwdLabel) copyPwdLabel.textContent = 'Copiata!';
            setTimeout(() => {
                if (copyPwdLabel) copyPwdLabel.textContent = 'Copia';
            }, 2000);
        } catch {
            clientPwdInput.select();
        }
    });

    btnTogglePwdVis?.addEventListener('click', () => {
        if (!clientPwdInput) return;
        const isPassword = clientPwdInput.type === 'password';
        clientPwdInput.type = isPassword ? 'text' : 'password';
        btnTogglePwdVis.replaceChildren(createEyeIcon(isPassword, 'w-4 h-4'));
        btnTogglePwdVis.setAttribute('title', isPassword ? 'Nascondi password' : 'Mostra password');
    });

    impostaNuovaPasswordRandom();

    const setResetButtonContent = (btn: HTMLButtonElement) => {
        const label = document.createElement('span');
        label.textContent = 'Reimposta password';
        btn.replaceChildren(keyIcon(), label);
    };

    const caricaClienti = async () => {
        if (!clientsList) return;
        try {
            const risposta = await fetch('/api/clienti');
            if (!risposta.ok) {
                const err = (await risposta.json().catch(() => ({}))) as { detail?: string };
                throw new Error(err.detail || `HTTP ${risposta.status}`);
            }
            const risultato = (await risposta.json()) as { dati?: ClienteItem[] };
            if (!Array.isArray(risultato.dati)) throw new Error('Formato della risposta non valido.');
            clientsList.replaceChildren();
            if (!risultato.dati.length) {
                const vuoto = document.createElement('p');
                vuoto.className = 'rounded-xl border border-zinc-800 bg-zinc-900 p-5 text-sm text-zinc-400';
                vuoto.textContent = 'Non ci sono ancora account clienti.';
                clientsList.appendChild(vuoto);
                return;
            }
            risultato.dati.forEach((cliente) => {
                const scheda = document.createElement('article');
                scheda.className =
                    'flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900 p-5 shadow-lg';
                const informazioni = document.createElement('div');
                informazioni.className = 'grid gap-1';
                const nome = document.createElement('strong');
                nome.className = 'text-base font-bold text-white';
                nome.textContent = cliente.nome;
                const email = document.createElement('span');
                email.className = 'text-xs text-zinc-400 font-mono';
                email.textContent = cliente.email;
                informazioni.append(nome, email);

                const azioni = document.createElement('div');
                azioni.className = 'flex items-center gap-3';

                const richieste = document.createElement('span');
                richieste.className =
                    'rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-mono font-bold text-sky-400';
                richieste.textContent = `${cliente.preventivi} ${cliente.preventivi === 1 ? 'preventivo' : 'preventivi'}`;

                const btnReset = document.createElement('button');
                btnReset.type = 'button';
                btnReset.className =
                    'rounded-lg border border-zinc-700 bg-zinc-800 hover:border-amber-500/50 hover:bg-amber-500/10 hover:text-amber-400 text-zinc-300 text-xs px-3 py-1.5 font-semibold transition cursor-pointer flex items-center gap-1.5';
                setResetButtonContent(btnReset);
                btnReset.addEventListener('click', async () => {
                    const passRandom = generateRandomPassword(14);
                    const nuovaPass = prompt(
                        `Inserisci la nuova password per ${cliente.email} (minimo ${PASSWORD_MIN_LENGTH} caratteri, pre-compilata casuale):`,
                        passRandom
                    );
                    if (!nuovaPass) return;
                    const check = validatePasswordSecurity(nuovaPass, undefined, PASSWORD_MIN_LENGTH);
                    if (!check.isValid) {
                        alert(
                            `La password deve contenere almeno ${PASSWORD_MIN_LENGTH} caratteri, una maiuscola, una minuscola e un numero.`
                        );
                        return;
                    }
                    try {
                        btnReset.disabled = true;
                        btnReset.textContent = 'Aggiornamento...';
                        const res = await fetch(`/api/clienti/${cliente.id}/password`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ password: nuovaPass }),
                        });
                        if (!res.ok) {
                            const err = (await res.json().catch(() => ({}))) as { detail?: string };
                            throw new Error(err.detail || `HTTP ${res.status}`);
                        }
                        alert(`Password aggiornata per ${cliente.email}! Comunicala al cliente.`);
                    } catch (e) {
                        alert(`Errore: ${e instanceof Error ? e.message : 'errore'}`);
                    } finally {
                        btnReset.disabled = false;
                        setResetButtonContent(btnReset);
                    }
                });

                const btnEliminaCliente = document.createElement('button');
                btnEliminaCliente.type = 'button';
                btnEliminaCliente.className =
                    'rounded-lg border border-red-500/20 bg-red-500/10 hover:border-red-500/40 hover:bg-red-500/20 text-red-400 text-xs px-3 py-1.5 font-semibold transition cursor-pointer flex items-center gap-1.5 shadow-sm';
                btnEliminaCliente.title = `Elimina account ${cliente.email}`;
                const delLabel = document.createElement('span');
                delLabel.textContent = 'Elimina';
                btnEliminaCliente.append(trashIcon(), delLabel);
                btnEliminaCliente.addEventListener('click', () => {
                    modals.apriConfermaEliminazione({
                        tipo: 'cliente',
                        id: cliente.id,
                        titolo: 'Elimina Account Cliente',
                        target: cliente.email,
                        dettagli: `Cliente: ${cliente.nome} · Richieste preventivo collegate: ${cliente.preventivi}`,
                        onConfirm: async () => {
                            const res = await fetch(`/api/clienti/${cliente.id}`, { method: 'DELETE' });
                            if (!res.ok) {
                                const err = (await res.json().catch(() => ({}))) as { detail?: string };
                                throw new Error(err.detail || `HTTP ${res.status}`);
                            }
                            mostraFeedbackClienti(`Account ${cliente.email} eliminato.`);
                            await caricaClienti();
                        },
                    });
                });

                azioni.append(richieste, btnReset, btnEliminaCliente);
                scheda.append(informazioni, azioni);
                clientsList.appendChild(scheda);
            });
        } catch (errore) {
            mostraFeedbackClienti(
                `Impossibile caricare gli account: ${errore instanceof Error ? errore.message : 'errore'}`,
                true
            );
        }
    };

    clientForm?.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        if (!clientSubmit) return;
        clientSubmit.disabled = true;
        mostraFeedbackClienti('Creazione account in corso...');
        const dati = new FormData(clientForm);
        try {
            const risposta = await fetch('/api/clienti', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nome: dati.get('nome'),
                    email: dati.get('email'),
                    password: dati.get('password'),
                }),
            });
            if (!risposta.ok) {
                const err = (await risposta.json().catch(() => ({}))) as { detail?: string };
                throw new Error(err.detail || `HTTP ${risposta.status}`);
            }
            const cliente = (await risposta.json()) as { email: string };
            clientForm.reset();
            impostaNuovaPasswordRandom();
            mostraFeedbackClienti(`Account creato per ${cliente.email}. Credenziali inviate via email.`);
            await caricaClienti();
        } catch (errore) {
            mostraFeedbackClienti(
                `Impossibile creare l’account: ${errore instanceof Error ? errore.message : 'errore'}`,
                true
            );
        } finally {
            clientSubmit.disabled = false;
        }
    });

    return { caricaClienti };
}
