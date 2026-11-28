import { CATEGORIE_LAVORO, type AdminModals } from './context';

interface StratigrafiaStep {
    fase?: string;
    titolo: string;
    dettaglio: string;
}

interface PhotoQueueItem {
    file: File;
    didascalia: string;
    previewUrl: string;
    titolo?: string;
    durata?: string;
    posterFile?: File | null;
}

interface VideoQueueItem {
    file: File;
    titolo: string;
    didascalia: string;
    durata: string;
    posterFile: File | null;
    previewUrl: string;
}

interface LavoroMediaItem {
    id: number;
    url: string;
    didascalia?: string;
    poster_url?: string;
    titolo?: string;
    durata?: string;
}

interface LavoroAdminItem {
    id: number;
    titolo: string;
    categoria: string;
    superficie_mq: number;
    localita: string;
    applicazione: string;
    supporto: string;
    ciclo_sistema: string;
    armatura: string;
    descrizione: string;
    stratigrafia_descrizione: string;
    stratigrafia_fasi?: StratigrafiaStep[];
    immagine_url?: string;
    foto_prima?: LavoroMediaItem[];
    foto_dopo?: LavoroMediaItem[];
    video_dopo?: LavoroMediaItem[];
}

export function initLavoriModule(modals: AdminModals) {
    const workForm = document.getElementById('work-form') as HTMLFormElement | null;
    const workFeedback = document.getElementById('work-feedback');
    const worksList = document.getElementById('works-list');
    const workSubmit = document.getElementById('work-submit') as HTMLButtonElement | null;
    const workFasiContainer = document.getElementById('work-fasi-container');
    const workAddFaseBtn = document.getElementById('work-add-fase');
    const workInputPrima = document.getElementById('work-input-prima') as HTMLInputElement | null;
    const workInputDopo = document.getElementById('work-input-dopo') as HTMLInputElement | null;
    const workInputVideo = document.getElementById('work-input-video') as HTMLInputElement | null;
    const workQueuePrimaEl = document.getElementById('work-queue-prima');
    const workQueueDopoEl = document.getElementById('work-queue-dopo');
    const workQueueVideoEl = document.getElementById('work-queue-video');
    const workCountPrimaEl = document.getElementById('work-count-prima');
    const workCountDopoEl = document.getElementById('work-count-dopo');
    const workCountVideoEl = document.getElementById('work-count-video');
    const workProgressWrap = document.getElementById('work-progress-wrap');
    const workProgressBar = document.getElementById('work-progress-bar');
    const worksTotalBadge = document.getElementById('works-total-badge');

    const mostraFeedbackLavori = (messaggio: string, errore = false) => {
        if (!workFeedback) return;
        workFeedback.textContent = messaggio;
        workFeedback.className = errore ? 'text-xs font-medium text-red-400' : 'text-xs font-medium text-sky-400';
    };

    const impostaProgressoLavori = (percentuale: number | null) => {
        if (!workProgressWrap || !workProgressBar) return;
        if (percentuale === null) {
            workProgressWrap.classList.add('hidden');
            workProgressBar.style.width = '0%';
            return;
        }
        workProgressWrap.classList.remove('hidden');
        workProgressBar.style.width = `${Math.max(4, Math.min(100, Math.round(percentuale)))}%`;
    };

    const formattaDimensione = (bytes: number) => {
        if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    };

    const formattaDurataSecondi = (secondi: number) => {
        if (!Number.isFinite(secondi) || secondi <= 0) return '';
        const tot = Math.round(secondi);
        const min = Math.floor(tot / 60);
        const sec = tot % 60;
        return `${min}:${String(sec).padStart(2, '0')}`;
    };

    const ottimizzaImmagineBrowser = async (file: File): Promise<File> => {
        if (!file || !file.type.startsWith('image/')) return file;
        if (file.size <= 900 * 1024) return file;
        try {
            const bitmap = await createImageBitmap(file);
            const maxLato = 1800;
            const scala = Math.min(1, maxLato / Math.max(bitmap.width, bitmap.height));
            const w = Math.max(1, Math.round(bitmap.width * scala));
            const h = Math.max(1, Math.round(bitmap.height * scala));
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                bitmap.close();
                return file;
            }
            ctx.drawImage(bitmap, 0, 0, w, h);
            bitmap.close();

            const mimeOut = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
            const extOut = mimeOut === 'image/webp' ? '.webp' : '.jpg';
            const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mimeOut, 0.85));
            if (!blob || blob.size >= file.size) return file;
            const baseName = (file.name || 'foto').replace(/\.[^.]+$/, '');
            return new File([blob], `${baseName}${extOut}`, { type: mimeOut });
        } catch {
            return file;
        }
    };

    const estraiMetadataVideoBrowser = (
        file: File
    ): Promise<{ durata: string; posterFile: File | null; previewUrl: string }> =>
        new Promise((resolve) => {
            const url = URL.createObjectURL(file);
            const video = document.createElement('video');
            video.muted = true;
            video.playsInline = true;
            video.preload = 'metadata';
            let risolto = false;

            const chiudi = (risultato: { durata: string; posterFile: File | null; previewUrl: string }) => {
                if (risolto) return;
                risolto = true;
                clearTimeout(timer);
                video.removeAttribute('src');
                video.load();
                URL.revokeObjectURL(url);
                resolve(risultato);
            };

            const timer = setTimeout(() => chiudi({ durata: '', posterFile: null, previewUrl: '' }), 4500);

            video.addEventListener('loadedmetadata', () => {
                const durata = formattaDurataSecondi(video.duration);
                const targetTime =
                    Number.isFinite(video.duration) && video.duration > 1.2 ? Math.min(1.5, video.duration / 3) : 0.1;
                try {
                    video.currentTime = targetTime;
                } catch {
                    chiudi({ durata, posterFile: null, previewUrl: '' });
                }
            });

            video.addEventListener('seeked', () => {
                const durata = formattaDurataSecondi(video.duration);
                try {
                    const maxW = 1080;
                    const vw = video.videoWidth || 1280;
                    const vh = video.videoHeight || 720;
                    const scala = Math.min(1, maxW / Math.max(vw, vh));
                    const canvas = document.createElement('canvas');
                    canvas.width = Math.max(1, Math.round(vw * scala));
                    canvas.height = Math.max(1, Math.round(vh * scala));
                    const ctx = canvas.getContext('2d');
                    if (!ctx) {
                        chiudi({ durata, posterFile: null, previewUrl: '' });
                        return;
                    }
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                    canvas.toBlob(
                        (blob) => {
                            if (!blob) {
                                chiudi({ durata, posterFile: null, previewUrl: '' });
                                return;
                            }
                            const posterFile = new File([blob], 'poster.jpg', { type: 'image/jpeg' });
                            const previewUrl = URL.createObjectURL(blob);
                            chiudi({ durata, posterFile, previewUrl });
                        },
                        'image/jpeg',
                        0.84
                    );
                } catch {
                    chiudi({ durata, posterFile: null, previewUrl: '' });
                }
            });

            video.addEventListener('error', () => chiudi({ durata: '', posterFile: null, previewUrl: '' }));
            video.src = url;
        });

    const creaBuilderFasi = (
        container: HTMLElement | null,
        addBtn: HTMLElement | null,
        fasiIniziali: StratigrafiaStep[] = []
    ) => {
        if (!container) {
            return {
                aggiungiRiga: () => {},
                impostaFasi: () => {},
                leggiFasi: (): StratigrafiaStep[] => [],
            };
        }

        const aggiornaNumeri = () => {
            Array.from(container.children).forEach((riga, idx) => {
                const badge = riga.querySelector('[data-fase-num]');
                if (badge) badge.textContent = String(idx + 1).padStart(2, '0');
            });
        };

        const aggiungiRiga = (step: StratigrafiaStep = { titolo: '', dettaglio: '' }) => {
            const riga = document.createElement('div');
            riga.className =
                'grid gap-2 rounded-xl border border-zinc-800 bg-zinc-900 p-3 sm:grid-cols-[36px_1fr_1.4fr_auto] sm:items-start';

            const badge = document.createElement('span');
            badge.dataset.faseNum = '1';
            badge.className =
                'flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/20 font-mono text-xs font-bold text-sky-400';

            const inputTitolo = document.createElement('input');
            inputTitolo.type = 'text';
            inputTitolo.maxLength = 160;
            inputTitolo.placeholder = 'Titolo fase (es. Prima mano airless)';
            inputTitolo.value = step.titolo || '';
            inputTitolo.dataset.faseTitolo = '1';
            inputTitolo.className =
                'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-sky-500';

            const inputDettaglio = document.createElement('input');
            inputDettaglio.type = 'text';
            inputDettaglio.maxLength = 1000;
            inputDettaglio.placeholder = 'Dettaglio tecnico dello strato applicato...';
            inputDettaglio.value = step.dettaglio || '';
            inputDettaglio.dataset.faseDettaglio = '1';
            inputDettaglio.className =
                'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-sky-500';

            const btnRimuovi = document.createElement('button');
            btnRimuovi.type = 'button';
            btnRimuovi.title = 'Rimuovi fase';
            btnRimuovi.className =
                'rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs font-bold text-zinc-400 transition hover:border-red-500/40 hover:text-red-400 cursor-pointer';
            btnRimuovi.textContent = '✕';
            btnRimuovi.addEventListener('click', () => {
                riga.remove();
                aggiornaNumeri();
            });

            riga.append(badge, inputTitolo, inputDettaglio, btnRimuovi);
            container.appendChild(riga);
            aggiornaNumeri();
        };

        const impostaFasi = (lista: StratigrafiaStep[]) => {
            container.replaceChildren();
            const items =
                lista && lista.length
                    ? lista
                    : [
                          { titolo: '', dettaglio: '' },
                          { titolo: '', dettaglio: '' },
                          { titolo: '', dettaglio: '' },
                      ];
            items.forEach((item) => aggiungiRiga(item));
        };

        const leggiFasi = (): StratigrafiaStep[] => {
            const out: StratigrafiaStep[] = [];
            Array.from(container.children).forEach((riga) => {
                const t = riga.querySelector<HTMLInputElement>('[data-fase-titolo]')?.value.trim() || '';
                const d = riga.querySelector<HTMLInputElement>('[data-fase-dettaglio]')?.value.trim() || '';
                if (!t) return;
                out.push({
                    fase: String(out.length + 1).padStart(2, '0'),
                    titolo: t,
                    dettaglio: d,
                });
            });
            return out;
        };

        addBtn?.addEventListener('click', () => {
            if (container.children.length >= 12) return;
            aggiungiRiga();
        });

        impostaFasi(fasiIniziali);
        return { aggiungiRiga, impostaFasi, leggiFasi };
    };

    const builderFasiForm = creaBuilderFasi(workFasiContainer, workAddFaseBtn, []);

    const codeMedia: {
        prima: PhotoQueueItem[];
        dopo: PhotoQueueItem[];
        video: VideoQueueItem[];
    } = {
        prima: [],
        dopo: [],
        video: [],
    };

    const renderCodaFoto = (tipo: 'prima' | 'dopo') => {
        const lista = codeMedia[tipo];
        const el = tipo === 'prima' ? workQueuePrimaEl : workQueueDopoEl;
        const countEl = tipo === 'prima' ? workCountPrimaEl : workCountDopoEl;
        if (!el || !countEl) return;
        countEl.textContent = `${lista.length} ${lista.length === 1 ? 'selezionata' : 'selezionate'}`;
        el.replaceChildren();

        lista.forEach((item, idx) => {
            const card = document.createElement('div');
            card.className = 'grid grid-cols-[54px_1fr_auto] items-center gap-2.5 rounded-lg border border-zinc-800 bg-zinc-900 p-2';

            const img = document.createElement('img');
            img.src = item.previewUrl;
            img.alt = item.file.name;
            img.className = 'h-12 w-14 rounded-md object-cover bg-zinc-950';

            const info = document.createElement('div');
            info.className = 'grid gap-1 min-w-0';
            const nome = document.createElement('span');
            nome.className = 'truncate text-[11px] font-semibold text-zinc-300';
            nome.textContent = `${item.file.name} (${formattaDimensione(item.file.size)})`;

            const did = document.createElement('input');
            did.type = 'text';
            did.maxLength = 300;
            did.placeholder = 'Didascalia foto (opzionale)...';
            did.value = item.didascalia;
            did.className =
                'w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-white placeholder-zinc-500 outline-none focus:border-sky-500';
            did.addEventListener('input', () => {
                item.didascalia = did.value;
            });
            info.append(nome, did);

            const del = document.createElement('button');
            del.type = 'button';
            del.className = 'rounded-md px-2 py-1 text-xs font-bold text-zinc-400 hover:bg-red-500/15 hover:text-red-400 cursor-pointer';
            del.textContent = '✕';
            del.addEventListener('click', () => {
                URL.revokeObjectURL(item.previewUrl);
                lista.splice(idx, 1);
                renderCodaFoto(tipo);
            });

            card.append(img, info, del);
            el.appendChild(card);
        });
    };

    const renderCodaVideo = () => {
        const lista = codeMedia.video;
        if (!workQueueVideoEl || !workCountVideoEl) return;
        workCountVideoEl.textContent = `${lista.length} ${lista.length === 1 ? 'selezionato' : 'selezionati'}`;
        workQueueVideoEl.replaceChildren();

        lista.forEach((item, idx) => {
            const card = document.createElement('div');
            card.className = 'grid gap-2 rounded-lg border border-zinc-800 bg-zinc-900 p-2.5';

            const top = document.createElement('div');
            top.className = 'grid grid-cols-[64px_1fr_auto] items-center gap-2.5';

            if (item.previewUrl) {
                const img = document.createElement('img');
                img.src = item.previewUrl;
                img.alt = item.titolo;
                img.className = 'h-12 w-16 rounded-md object-cover bg-zinc-950 border border-zinc-800';
                top.appendChild(img);
            } else {
                const box = document.createElement('div');
                box.className =
                    'flex h-12 w-16 items-center justify-center rounded-md bg-zinc-950 border border-zinc-800 text-xs font-bold text-emerald-400';
                box.textContent = '▶ MP4';
                top.appendChild(box);
            }

            const meta = document.createElement('div');
            meta.className = 'min-w-0';
            const nome = document.createElement('span');
            nome.className = 'block truncate text-[11px] font-semibold text-zinc-200';
            nome.textContent = item.file.name;
            const infoSize = document.createElement('span');
            infoSize.className = 'text-[10px] font-mono text-zinc-400';
            infoSize.textContent = `${formattaDimensione(item.file.size)}${item.durata ? ` · ${item.durata}` : ''}`;
            meta.append(nome, infoSize);

            const del = document.createElement('button');
            del.type = 'button';
            del.className = 'rounded-md px-2 py-1 text-xs font-bold text-zinc-400 hover:bg-red-500/15 hover:text-red-400 cursor-pointer';
            del.textContent = '✕';
            del.addEventListener('click', () => {
                if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
                lista.splice(idx, 1);
                renderCodaVideo();
            });

            top.append(meta, del);

            const campi = document.createElement('div');
            campi.className = 'grid grid-cols-[1fr_76px] gap-1.5';
            const inTitolo = document.createElement('input');
            inTitolo.type = 'text';
            inTitolo.maxLength = 160;
            inTitolo.placeholder = 'Titolo video...';
            inTitolo.value = item.titolo;
            inTitolo.className =
                'w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-white placeholder-zinc-500 outline-none focus:border-emerald-500';
            inTitolo.addEventListener('input', () => {
                item.titolo = inTitolo.value;
            });

            const inDurata = document.createElement('input');
            inDurata.type = 'text';
            inDurata.maxLength = 20;
            inDurata.placeholder = '0:15';
            inDurata.value = item.durata;
            inDurata.className =
                'w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] font-mono text-white placeholder-zinc-500 outline-none focus:border-emerald-500';
            inDurata.addEventListener('input', () => {
                item.durata = inDurata.value;
            });
            campi.append(inTitolo, inDurata);

            const inDesc = document.createElement('input');
            inDesc.type = 'text';
            inDesc.maxLength = 300;
            inDesc.placeholder = 'Breve descrizione del video (opzionale)...';
            inDesc.value = item.didascalia;
            inDesc.className =
                'w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-white placeholder-zinc-500 outline-none focus:border-emerald-500';
            inDesc.addEventListener('input', () => {
                item.didascalia = inDesc.value;
            });

            card.append(top, campi, inDesc);
            workQueueVideoEl.appendChild(card);
        });
    };

    const aggiungiFotoACoda = (tipo: 'prima' | 'dopo', files: FileList | null) => {
        Array.from(files || []).forEach((file) => {
            if (file.size > 10 * 1024 * 1024) {
                mostraFeedbackLavori(`"${file.name}" supera i 10 MB ed è stato saltato.`, true);
                return;
            }
            codeMedia[tipo].push({
                file,
                didascalia: '',
                previewUrl: URL.createObjectURL(file),
            });
        });
        renderCodaFoto(tipo);
    };

    workInputPrima?.addEventListener('change', () => {
        aggiungiFotoACoda('prima', workInputPrima.files);
        workInputPrima.value = '';
    });

    workInputDopo?.addEventListener('change', () => {
        aggiungiFotoACoda('dopo', workInputDopo.files);
        workInputDopo.value = '';
    });

    workInputVideo?.addEventListener('change', async () => {
        const files = Array.from(workInputVideo.files || []);
        workInputVideo.value = '';
        for (const file of files) {
            if (file.size > 30 * 1024 * 1024) {
                mostraFeedbackLavori(`Il video "${file.name}" supera i 30 MB: comprimilo prima del caricamento.`, true);
                continue;
            }
            const meta = await estraiMetadataVideoBrowser(file);
            const cleanTitle = (file.name || 'Video risultato').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
            codeMedia.video.push({
                file,
                titolo: cleanTitle || 'Ripresa risultato finale',
                didascalia: '',
                durata: meta.durata,
                posterFile: meta.posterFile,
                previewUrl: meta.previewUrl,
            });
            renderCodaVideo();
        }
    });

    const svuotaCodeMedia = () => {
        (['prima', 'dopo'] as const).forEach((k) => {
            codeMedia[k].forEach((item) => {
                if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
            });
            codeMedia[k].length = 0;
        });
        codeMedia.video.forEach((item) => {
            if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        });
        codeMedia.video.length = 0;
        renderCodaFoto('prima');
        renderCodaFoto('dopo');
        renderCodaVideo();
    };

    const caricaSingoloMediaSuApi = async (
        lavoroId: number,
        tipo: 'prima' | 'dopo' | 'video',
        item: { file: File; titolo?: string; didascalia?: string; durata?: string; posterFile?: File | null },
        ordine: number
    ) => {
        const fd = new FormData();
        fd.append('tipo', tipo);
        const fileDaCaricare = tipo === 'video' ? item.file : await ottimizzaImmagineBrowser(item.file);
        fd.append('file', fileDaCaricare);
        fd.append('ordine', String(ordine));
        if (item.titolo) fd.append('titolo', item.titolo);
        if (item.didascalia) fd.append('didascalia', item.didascalia);
        if (item.durata) fd.append('durata', item.durata);
        if (tipo === 'video' && item.posterFile) {
            fd.append('poster', item.posterFile);
        }
        const res = await fetch(`/api/lavori/${lavoroId}/media`, {
            method: 'POST',
            body: fd,
        });
        if (!res.ok) {
            let detail = `HTTP ${res.status}`;
            try {
                detail = ((await res.json()) as { detail?: string }).detail || detail;
            } catch {
                // ignore
            }
            throw new Error(detail);
        }
        return res.json();
    };

    const creaCampoLavoro = (
        etichetta: string,
        valore: string | number | undefined,
        opz: { multilinea?: boolean; tipo?: string; opzioni?: string[] | null; placeholder?: string } = {}
    ) => {
        const { multilinea = false, tipo = 'text', opzioni = null, placeholder = '' } = opz;
        const contenitore = document.createElement('label');
        contenitore.className = 'grid gap-1.5 text-xs font-semibold text-zinc-300';
        contenitore.append(document.createTextNode(etichetta));
        let campo: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
        if (opzioni) {
            const sel = document.createElement('select');
            opzioni.forEach((optVal) => {
                const opt = document.createElement('option');
                opt.value = optVal;
                opt.textContent = optVal;
                sel.appendChild(opt);
            });
            sel.value = opzioni.includes(String(valore ?? '')) ? String(valore) : opzioni[0];
            campo = sel;
        } else if (multilinea) {
            const ta = document.createElement('textarea');
            ta.value = String(valore ?? '');
            if (placeholder) ta.placeholder = placeholder;
            ta.rows = 2;
            ta.maxLength = 3000;
            campo = ta;
        } else {
            const inp = document.createElement('input');
            inp.type = tipo;
            inp.value = String(valore ?? '');
            if (placeholder) inp.placeholder = placeholder;
            if (tipo === 'number') {
                inp.min = '0';
                inp.max = '1000000';
            } else {
                inp.maxLength = 160;
            }
            campo = inp;
        }
        campo.className =
            'w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-sm font-normal text-white placeholder-zinc-500 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20';
        contenitore.appendChild(campo);
        return { contenitore, campo };
    };

    const openWorkIds = new Set<number>();

    const caricaLavori = async () => {
        if (!worksList) return;
        try {
            const risposta = await fetch('/api/lavori');
            if (!risposta.ok) throw new Error(`HTTP ${risposta.status}`);
            const risultato = (await risposta.json()) as { dati?: LavoroAdminItem[] };
            if (!Array.isArray(risultato.dati)) throw new Error('Formato della risposta non valido.');
            worksList.replaceChildren();
            if (worksTotalBadge) {
                const n = risultato.dati.length;
                worksTotalBadge.textContent = `${n} ${n === 1 ? 'cantiere' : 'cantieri'}`;
            }
            if (!risultato.dati.length) {
                const vuoto = document.createElement('p');
                vuoto.className = 'rounded-xl border border-zinc-800 bg-zinc-900 p-5 text-sm text-zinc-400';
                vuoto.textContent =
                    'Nessun lavoro pubblicato da Admin al momento. Usa il modulo completo qui sopra per aggiungerne uno: apparirà affiancato nella pagina /lavori.';
                worksList.appendChild(vuoto);
                return;
            }

            risultato.dati.forEach((lavoro) => {
                const fotoPrima = Array.isArray(lavoro.foto_prima) ? lavoro.foto_prima : [];
                const fotoDopo = Array.isArray(lavoro.foto_dopo) ? lavoro.foto_dopo : [];
                const videoDopo = Array.isArray(lavoro.video_dopo) ? lavoro.video_dopo : [];
                const isExpanded = openWorkIds.has(lavoro.id);

                const scheda = document.createElement('article');
                scheda.className = 'rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 shadow-xl';

                const header = document.createElement('div');
                header.className = 'grid gap-4 md:grid-cols-[220px_1fr] items-start';

                const coverBox = document.createElement('div');
                coverBox.className = 'overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 aspect-[16/10]';
                if (fotoPrima[0] && fotoDopo[0]) {
                    coverBox.classList.add('grid', 'grid-cols-2', 'gap-0.5');
                    const img1 = document.createElement('img');
                    img1.src = fotoPrima[0].url;
                    img1.alt = `Prima: ${lavoro.titolo}`;
                    img1.className = 'h-full w-full object-cover';
                    const img2 = document.createElement('img');
                    img2.src = fotoDopo[0].url;
                    img2.alt = `Dopo: ${lavoro.titolo}`;
                    img2.className = 'h-full w-full object-cover';
                    coverBox.append(img1, img2);
                } else if (lavoro.immagine_url) {
                    const img = document.createElement('img');
                    img.src = lavoro.immagine_url;
                    img.alt = lavoro.titolo;
                    img.className = 'h-full w-full object-cover';
                    coverBox.appendChild(img);
                } else {
                    const ph = document.createElement('div');
                    ph.className = 'flex h-full w-full items-center justify-center text-xs text-zinc-500';
                    ph.textContent = 'Nessuna foto';
                    coverBox.appendChild(ph);
                }

                const summary = document.createElement('div');
                summary.className = 'grid gap-2.5';

                const badgesRow = document.createElement('div');
                badgesRow.className = 'flex flex-wrap items-center gap-2';

                const bCat = document.createElement('span');
                bCat.className =
                    'rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-sky-400';
                bCat.textContent = lavoro.categoria || 'Impermeabilizzazioni';
                badgesRow.appendChild(bCat);

                if (lavoro.superficie_mq > 0) {
                    const bMq = document.createElement('span');
                    bMq.className = 'rounded-full bg-sky-600 px-2.5 py-0.5 text-[11px] font-bold text-white';
                    bMq.textContent = `${lavoro.superficie_mq} mq`;
                    badgesRow.appendChild(bMq);
                }

                const bMedia = document.createElement('button');
                bMedia.type = 'button';
                bMedia.title = 'Mostra o nascondi foto, video e modifica scheda';
                bMedia.className =
                    'rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300 transition hover:border-sky-500 hover:text-white cursor-pointer';
                bMedia.textContent = `${fotoPrima.length} Prima · ${fotoDopo.length} Dopo · ${videoDopo.length} Video`;
                badgesRow.appendChild(bMedia);

                const hTitle = document.createElement('h4');
                hTitle.className = 'text-lg font-bold text-white leading-snug';
                hTitle.textContent = lavoro.titolo;

                const specsLine = [lavoro.localita, lavoro.supporto, lavoro.ciclo_sistema, lavoro.armatura]
                    .filter(Boolean)
                    .join(' · ');
                const pSpecs = document.createElement('p');
                pSpecs.className = 'text-xs text-zinc-400';
                pSpecs.textContent = specsLine || 'Clicca "Modifica / Media" per gestire scheda e allegati.';

                const topActions = document.createElement('div');
                topActions.className = 'flex flex-wrap items-center gap-2 pt-1';

                const linkPub = document.createElement('a');
                linkPub.href = `/lavori#cantiere-${lavoro.id}`;
                linkPub.target = '_blank';
                linkPub.rel = 'noopener noreferrer';
                linkPub.className =
                    'rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-sky-500 hover:text-white';
                linkPub.textContent = 'Vedi sul sito ↗';

                const creaUploadRapido = (tipo: 'prima' | 'dopo' | 'video', label: string, accept: string, colorCls: string) => {
                    const lbl = document.createElement('label');
                    lbl.className = `cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${colorCls}`;
                    lbl.textContent = label;
                    const inp = document.createElement('input');
                    inp.type = 'file';
                    inp.multiple = true;
                    inp.accept = accept;
                    inp.className = 'sr-only';
                    inp.addEventListener('change', async () => {
                        const files = Array.from(inp.files || []);
                        inp.value = '';
                        if (!files.length) return;
                        mostraFeedbackLavori(`Caricamento ${files.length} file (${tipo}) su "${lavoro.titolo}"...`);
                        try {
                            const baseOrder =
                                tipo === 'prima' ? fotoPrima.length : tipo === 'dopo' ? fotoDopo.length : videoDopo.length;
                            for (let i = 0; i < files.length; i++) {
                                const f = files[i];
                                const item: {
                                    file: File;
                                    titolo: string;
                                    didascalia: string;
                                    durata: string;
                                    posterFile: File | null;
                                } = { file: f, titolo: '', didascalia: '', durata: '', posterFile: null };
                                if (tipo === 'video') {
                                    if (f.size > 30 * 1024 * 1024) throw new Error(`"${f.name}" supera i 30 MB.`);
                                    const meta = await estraiMetadataVideoBrowser(f);
                                    item.durata = meta.durata;
                                    item.posterFile = meta.posterFile;
                                    item.titolo = (f.name || 'Video risultato')
                                        .replace(/\.[^.]+$/, '')
                                        .replace(/[_-]+/g, ' ')
                                        .trim();
                                }
                                await caricaSingoloMediaSuApi(lavoro.id, tipo, item, baseOrder + i);
                            }
                            mostraFeedbackLavori('Media aggiunti con successo.');
                            await caricaLavori();
                        } catch (err) {
                            mostraFeedbackLavori(
                                `Errore upload media: ${err instanceof Error ? err.message : 'errore'}`,
                                true
                            );
                        }
                    });
                    lbl.appendChild(inp);
                    return lbl;
                };

                const btnAddPrima = creaUploadRapido(
                    'prima',
                    '+ Foto Prima',
                    'image/jpeg,image/png,image/webp',
                    'border-zinc-700 bg-zinc-950 text-zinc-200 hover:border-sky-500'
                );
                const btnAddDopo = creaUploadRapido(
                    'dopo',
                    '+ Foto Dopo',
                    'image/jpeg,image/png,image/webp',
                    'border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                );
                const btnAddVideo = creaUploadRapido(
                    'video',
                    '+ Video Dopo',
                    'video/mp4,video/webm,video/quicktime',
                    'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                );

                const btnToggleDrawer = document.createElement('button');
                btnToggleDrawer.type = 'button';
                btnToggleDrawer.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
                btnToggleDrawer.className =
                    'rounded-lg border border-sky-500/35 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:border-sky-400 hover:bg-sky-500/20 cursor-pointer';
                btnToggleDrawer.textContent = isExpanded ? 'Chiudi modifica ▴' : 'Modifica / Media ▾';

                const elimina = document.createElement('button');
                elimina.type = 'button';
                elimina.className =
                    'ml-auto rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 transition hover:border-red-500/40 hover:bg-red-500/20 cursor-pointer';
                elimina.textContent = 'Elimina lavoro';
                elimina.addEventListener('click', () => {
                    modals.apriConfermaEliminazione({
                        tipo: 'lavoro',
                        id: lavoro.id,
                        titolo: 'Elimina Lavoro dalla Galleria',
                        target: lavoro.titolo,
                        dettagli: `${fotoPrima.length} foto Prima · ${fotoDopo.length} foto Dopo · ${videoDopo.length} video verranno eliminati definitivamente.`,
                        onConfirm: async () => {
                            const res = await fetch(`/api/lavori/${lavoro.id}`, { method: 'DELETE' });
                            if (!res.ok) {
                                const err = (await res.json().catch(() => ({}))) as { detail?: string };
                                throw new Error(err.detail || `HTTP ${res.status}`);
                            }
                            openWorkIds.delete(lavoro.id);
                            mostraFeedbackLavori('Lavoro eliminato.');
                            await caricaLavori();
                        },
                    });
                });

                topActions.append(linkPub, btnAddPrima, btnAddDopo, btnAddVideo, btnToggleDrawer, elimina);
                summary.append(badgesRow, hTitle, pSpecs, topActions);
                header.append(coverBox, summary);
                scheda.appendChild(header);

                const drawer = document.createElement('div');
                drawer.className = `${isExpanded ? 'grid' : 'hidden'} mt-5 gap-5 border-t border-zinc-800 pt-5`;

                const toggleDrawer = () => {
                    const nowOpen = drawer.classList.contains('hidden');
                    drawer.classList.toggle('hidden', !nowOpen);
                    drawer.classList.toggle('grid', nowOpen);
                    btnToggleDrawer.setAttribute('aria-expanded', nowOpen ? 'true' : 'false');
                    btnToggleDrawer.textContent = nowOpen ? 'Chiudi modifica ▴' : 'Modifica / Media ▾';
                    if (nowOpen) openWorkIds.add(lavoro.id);
                    else openWorkIds.delete(lavoro.id);
                };
                btnToggleDrawer.addEventListener('click', toggleDrawer);
                bMedia.addEventListener('click', toggleDrawer);

                const tuttiMediaCard = [
                    ...fotoPrima.filter((m) => m.id > 0).map((m) => ({ ...m, badge: 'PRIMA', badgeCls: 'bg-zinc-900 text-white' })),
                    ...fotoDopo.filter((m) => m.id > 0).map((m) => ({ ...m, badge: 'DOPO', badgeCls: 'bg-sky-600 text-white' })),
                    ...videoDopo.map((v) => ({
                        id: v.id,
                        url: v.poster_url || '',
                        didascalia: v.titolo,
                        badge: `VIDEO${v.durata ? ` ${v.durata}` : ''}`,
                        badgeCls: 'bg-emerald-600 text-white',
                    })),
                ];

                if (tuttiMediaCard.length > 0) {
                    const mediaSection = document.createElement('div');
                    mediaSection.className = 'grid gap-2.5';

                    const mediaHead = document.createElement('div');
                    mediaHead.className = 'flex flex-wrap items-center justify-between gap-2';
                    const mediaTitle = document.createElement('span');
                    mediaTitle.className = 'text-xs font-bold uppercase tracking-wider text-zinc-300';
                    mediaTitle.textContent = `Foto e video caricati (${tuttiMediaCard.length})`;
                    const mediaHint = document.createElement('span');
                    mediaHint.className = 'text-[11px] text-zinc-500';
                    mediaHint.textContent = 'Clicca ✕ per eliminare un singolo file';
                    mediaHead.append(mediaTitle, mediaHint);

                    const mediaStrip = document.createElement('div');
                    mediaStrip.className = 'grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-6';
                    tuttiMediaCard.forEach((m) => {
                        const tile = document.createElement('div');
                        tile.className = 'relative overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 aspect-[4/3] group';

                        if (m.url) {
                            const img = document.createElement('img');
                            img.src = m.url;
                            img.alt = m.didascalia || m.badge;
                            img.loading = 'lazy';
                            img.className = 'h-full w-full object-cover';
                            tile.appendChild(img);
                        } else {
                            const ph = document.createElement('div');
                            ph.className = 'flex h-full w-full items-center justify-center text-xs font-bold text-emerald-400';
                            ph.textContent = '▶ VIDEO';
                            tile.appendChild(ph);
                        }

                        const b = document.createElement('span');
                        b.className = `absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider ${m.badgeCls}`;
                        b.textContent = m.badge;

                        const btnDelM = document.createElement('button');
                        btnDelM.type = 'button';
                        btnDelM.title = 'Elimina questo file';
                        btnDelM.className =
                            'absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950/90 text-[11px] font-bold text-red-400 border border-red-500/40 hover:bg-red-600 hover:text-white cursor-pointer';
                        btnDelM.textContent = '✕';
                        btnDelM.addEventListener('click', () => {
                            modals.apriConfermaEliminazione({
                                tipo: 'lavoro',
                                id: m.id,
                                titolo: 'Rimuovi foto o video dal cantiere',
                                target: `${m.badge} · ${lavoro.titolo}`,
                                dettagli: 'Il file verrà eliminato definitivamente dallo storage del cantiere.',
                                onConfirm: async () => {
                                    const res = await fetch(`/api/lavori/${lavoro.id}/media/${m.id}`, { method: 'DELETE' });
                                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                                    mostraFeedbackLavori('File rimosso.');
                                    await caricaLavori();
                                },
                            });
                        });

                        tile.append(b, btnDelM);
                        mediaStrip.appendChild(tile);
                    });
                    mediaSection.append(mediaHead, mediaStrip);
                    drawer.appendChild(mediaSection);
                }

                const editorWrap = document.createElement('div');
                editorWrap.className = 'grid gap-4 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4';

                const editorHeading = document.createElement('p');
                editorHeading.className = 'text-xs font-bold uppercase tracking-wider text-sky-400';
                editorHeading.textContent = 'Modifica scheda tecnica, testi e stratigrafia';

                const gridCampi = document.createElement('div');
                gridCampi.className = 'grid gap-3 sm:grid-cols-2 lg:grid-cols-4';
                const fTitolo = creaCampoLavoro('Titolo *', lavoro.titolo);
                fTitolo.contenitore.classList.add('sm:col-span-2');
                const fCat = creaCampoLavoro('Categoria', lavoro.categoria, { opzioni: CATEGORIE_LAVORO });
                const fMq = creaCampoLavoro('Superficie (mq)', lavoro.superficie_mq || '', { tipo: 'number' });
                const fLoc = creaCampoLavoro('Località', lavoro.localita);
                const fApp = creaCampoLavoro('Metodo applicativo', lavoro.applicazione);
                const fSupp = creaCampoLavoro('Supporto esistente', lavoro.supporto);
                const fCiclo = creaCampoLavoro('Ciclo e sistema', lavoro.ciclo_sistema);
                const fArm = creaCampoLavoro('Armatura strutturale', lavoro.armatura);
                fArm.contenitore.classList.add('sm:col-span-2');
                const fDesc = creaCampoLavoro('Riepilogo intervento', lavoro.descrizione, { multilinea: true });
                fDesc.contenitore.classList.add('sm:col-span-2', 'lg:col-span-4');
                const fStratDesc = creaCampoLavoro('Descrizione stratigrafia', lavoro.stratigrafia_descrizione, {
                    multilinea: true,
                });
                fStratDesc.contenitore.classList.add('sm:col-span-2', 'lg:col-span-4');

                gridCampi.append(
                    fTitolo.contenitore,
                    fCat.contenitore,
                    fMq.contenitore,
                    fLoc.contenitore,
                    fApp.contenitore,
                    fSupp.contenitore,
                    fCiclo.contenitore,
                    fArm.contenitore,
                    fDesc.contenitore,
                    fStratDesc.contenitore
                );

                const fasiHead = document.createElement('div');
                fasiHead.className = 'flex items-center justify-between gap-2';
                const fasiLbl = document.createElement('span');
                fasiLbl.className = 'text-xs font-bold uppercase tracking-wider text-zinc-300';
                fasiLbl.textContent = 'Fasi della stratigrafia';
                const fasiAdd = document.createElement('button');
                fasiAdd.type = 'button';
                fasiAdd.className =
                    'rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-400 hover:bg-sky-500/25 cursor-pointer';
                fasiAdd.textContent = '+ Aggiungi fase';
                fasiHead.append(fasiLbl, fasiAdd);

                const fasiListEl = document.createElement('div');
                fasiListEl.className = 'grid gap-2';
                const fasiBuilder = creaBuilderFasi(
                    fasiListEl,
                    fasiAdd,
                    Array.isArray(lavoro.stratigrafia_fasi) && lavoro.stratigrafia_fasi.length
                        ? lavoro.stratigrafia_fasi
                        : [{ titolo: '', dettaglio: '' }]
                );

                const salva = document.createElement('button');
                salva.type = 'button';
                salva.className =
                    'justify-self-start rounded-xl bg-sky-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-sky-500 cursor-pointer';
                salva.textContent = 'Salva modifiche scheda';
                salva.addEventListener('click', async () => {
                    salva.disabled = true;
                    try {
                        const res = await fetch(`/api/lavori/${lavoro.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                titolo: fTitolo.campo.value,
                                categoria: fCat.campo.value,
                                superficie_mq: Number(fMq.campo.value || 0),
                                localita: fLoc.campo.value,
                                applicazione: fApp.campo.value,
                                supporto: fSupp.campo.value,
                                ciclo_sistema: fCiclo.campo.value,
                                armatura: fArm.campo.value,
                                descrizione: fDesc.campo.value,
                                stratigrafia_descrizione: fStratDesc.campo.value,
                                stratigrafia_fasi: fasiBuilder.leggiFasi(),
                            }),
                        });
                        if (!res.ok) {
                            const err = (await res.json().catch(() => ({}))) as { detail?: string };
                            throw new Error(err.detail || `HTTP ${res.status}`);
                        }
                        openWorkIds.delete(lavoro.id);
                        mostraFeedbackLavori('Scheda tecnica aggiornata.');
                        await caricaLavori();
                    } catch (errore) {
                        mostraFeedbackLavori(
                            `Impossibile salvare: ${errore instanceof Error ? errore.message : 'errore'}`,
                            true
                        );
                    } finally {
                        salva.disabled = false;
                    }
                });

                editorWrap.append(editorHeading, gridCampi, fasiHead, fasiListEl, salva);
                drawer.appendChild(editorWrap);
                scheda.appendChild(drawer);
                worksList.appendChild(scheda);
            });
        } catch (errore) {
            mostraFeedbackLavori(
                `Impossibile caricare la galleria: ${errore instanceof Error ? errore.message : 'errore'}`,
                true
            );
        }
    };

    workForm?.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        if (!workSubmit) return;
        const fd = new FormData(workForm);
        const titolo = String(fd.get('titolo') || '').trim();
        if (!titolo) {
            mostraFeedbackLavori('Inserisci almeno il titolo del lavoro.', true);
            return;
        }
        if (codeMedia.prima.length === 0 && codeMedia.dopo.length === 0) {
            mostraFeedbackLavori('Seleziona almeno una foto Prima o una foto Dopo per pubblicare il lavoro.', true);
            return;
        }

        workSubmit.disabled = true;
        impostaProgressoLavori(6);
        mostraFeedbackLavori('Salvataggio scheda tecnica in corso...');

        const payload = {
            titolo,
            categoria: String(fd.get('categoria') || 'Impermeabilizzazioni'),
            localita: String(fd.get('localita') || '').trim(),
            superficie_mq: Math.max(0, Number(fd.get('superficie_mq') || 0) || 0),
            applicazione: String(fd.get('applicazione') || '').trim(),
            supporto: String(fd.get('supporto') || '').trim(),
            ciclo_sistema: String(fd.get('ciclo_sistema') || '').trim(),
            armatura: String(fd.get('armatura') || '').trim(),
            descrizione: String(fd.get('descrizione') || '').trim(),
            stratigrafia_descrizione: String(fd.get('stratigrafia_descrizione') || '').trim(),
            stratigrafia_fasi: builderFasiForm.leggiFasi(),
        };

        let createdId: number | null = null;
        try {
            const resCreate = await fetch('/api/lavori', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            if (!resCreate.ok) {
                let detail = `HTTP ${resCreate.status}`;
                try {
                    detail = ((await resCreate.json()) as { detail?: string }).detail || detail;
                } catch {
                    // ignore
                }
                throw new Error(detail);
            }
            const created = (await resCreate.json()) as { id: number };
            createdId = created.id;

            const uploadTasks: Array<{
                tipo: 'prima' | 'dopo' | 'video';
                label: string;
                item: PhotoQueueItem | VideoQueueItem;
                ordine: number;
            }> = [
                ...codeMedia.prima.map((item, idx) => ({ tipo: 'prima' as const, label: `Foto Prima ${idx + 1}`, item, ordine: idx })),
                ...codeMedia.dopo.map((item, idx) => ({ tipo: 'dopo' as const, label: `Foto Dopo ${idx + 1}`, item, ordine: idx })),
                ...codeMedia.video.map((item, idx) => ({ tipo: 'video' as const, label: `Video ${idx + 1}`, item, ordine: idx })),
            ];

            for (let i = 0; i < uploadTasks.length; i++) {
                const task = uploadTasks[i];
                const pct = 12 + ((i + 1) / uploadTasks.length) * 84;
                mostraFeedbackLavori(`Caricamento ${i + 1}/${uploadTasks.length}: ${task.label}...`);
                impostaProgressoLavori(pct);
                await caricaSingoloMediaSuApi(createdId, task.tipo, task.item, task.ordine);
            }

            impostaProgressoLavori(100);
            workForm.reset();
            builderFasiForm.impostaFasi([]);
            svuotaCodeMedia();
            mostraFeedbackLavori(`Lavoro pubblicato con successo (${uploadTasks.length} media caricati)! Visibile subito su /lavori.`);
            await caricaLavori();
        } catch (errore) {
            const msg = errore instanceof Error ? errore.message : 'errore';
            if (createdId) {
                mostraFeedbackLavori(
                    `Scheda creata (#${createdId}) ma errore durante il caricamento media: ${msg}. Puoi completare gli allegati nella lista sotto.`,
                    true
                );
                await caricaLavori();
            } else {
                mostraFeedbackLavori(`Impossibile pubblicare: ${msg}`, true);
            }
        } finally {
            workSubmit.disabled = false;
            setTimeout(() => impostaProgressoLavori(null), 900);
        }
    });

    const clearList = () => {
        worksList?.replaceChildren();
    };

    return { caricaLavori, clearList };
}
