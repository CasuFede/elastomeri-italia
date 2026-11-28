import { env } from 'cloudflare:workers';
import {
    CATEGORIE_LAVORO_VALIDE,
    type CategoriaLavoro,
    type LavoroMediaFoto,
    type LavoroProgetto,
    type LavoroStratigrafiaStep,
    type LavoroVideo,
} from '../data/lavori';

interface LavoroApiMedia {
    id: number;
    url: string;
    alt?: string;
    didascalia?: string;
    ordine?: number;
}

interface LavoroApiVideo {
    id: number;
    url: string;
    poster_url?: string;
    titolo?: string;
    durata?: string;
    descrizione?: string;
    ordine?: number;
}

interface LavoroApiItem {
    id: number;
    titolo: string;
    categoria?: string;
    descrizione?: string;
    localita?: string;
    superficie_mq?: number;
    supporto?: string;
    ciclo_sistema?: string;
    armatura?: string;
    applicazione?: string;
    stratigrafia_descrizione?: string;
    stratigrafia_fasi?: LavoroStratigrafiaStep[];
    foto_prima?: LavoroApiMedia[];
    foto_dopo?: LavoroApiMedia[];
    video_dopo?: LavoroApiVideo[];
    immagine_url?: string;
}

function normalizzaCategoria(val?: string): CategoriaLavoro {
    if (val && CATEGORIE_LAVORO_VALIDE.includes(val as CategoriaLavoro)) {
        return val as CategoriaLavoro;
    }
    return 'Impermeabilizzazioni';
}

/**
 * Carica e normalizza l'elenco pubblico dei cantieri dal backend API
 * (via Cloudflare Service Binding `env.API` con fallback HTTP e timeout).
 */
export async function fetchLavoriPubblici(origin: string): Promise<LavoroProgetto[]> {
    try {
        const api = (env as unknown as { API?: { fetch: (req: Request) => Promise<Response> } })?.API;
        const reqUrl = new URL('/api/lavori', origin).toString();
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4500);
        let res: Response;
        try {
            res =
                api && typeof api.fetch === 'function'
                    ? await api.fetch(new Request(reqUrl, { method: 'GET', signal: controller.signal }))
                    : await fetch(reqUrl, { signal: controller.signal });
        } finally {
            clearTimeout(timeoutId);
        }

        if (!res.ok) return [];
        const body = (await res.json()) as { dati?: LavoroApiItem[] };
        if (!Array.isArray(body?.dati)) return [];

        return body.dati.map((item): LavoroProgetto => {
            const fotoPrima: LavoroMediaFoto[] = (item.foto_prima ?? []).map((f, i) => ({
                src: f.url,
                alt: f.alt || `Stato iniziale ${i + 1}: ${item.titolo}`,
                didascalia: f.didascalia || undefined,
            }));
            const fotoDopo: LavoroMediaFoto[] = (item.foto_dopo ?? []).map((f, i) => ({
                src: f.url,
                alt: f.alt || `Risultato finale ${i + 1}: ${item.titolo}`,
                didascalia: f.didascalia || undefined,
            }));
            if (fotoPrima.length === 0 && fotoDopo.length === 0 && item.immagine_url) {
                fotoDopo.push({
                    src: item.immagine_url,
                    alt: `Intervento realizzato da Poliurea System: ${item.titolo}`,
                    didascalia: item.descrizione || undefined,
                });
            }

            const videoDopo: LavoroVideo[] = (item.video_dopo ?? []).map((v) => ({
                src: v.url,
                poster:
                    v.poster_url ||
                    fotoDopo[0]?.src ||
                    fotoPrima[0]?.src ||
                    '/images/hero-capannone-poliurea-bianca.webp',
                titolo: v.titolo || 'Video del risultato',
                durata: v.durata || undefined,
                descrizione: v.descrizione || undefined,
            }));

            const fasi: LavoroStratigrafiaStep[] = Array.isArray(item.stratigrafia_fasi)
                ? item.stratigrafia_fasi
                      .filter((s) => s && typeof s.titolo === 'string' && s.titolo.trim().length > 0)
                      .map((s, idx) => ({
                          fase: (s.fase || '').trim() || String(idx + 1).padStart(2, '0'),
                          titolo: s.titolo.trim(),
                          dettaglio: (s.dettaglio || '').trim(),
                      }))
                : [];

            return {
                id: `cantiere-${item.id}`,
                categoria: normalizzaCategoria(item.categoria),
                titolo: item.titolo,
                localita: item.localita || 'Genova e Liguria',
                superficieMq: Number(item.superficie_mq || 0),
                supporto: item.supporto || '',
                cicloSistema: item.ciclo_sistema || '',
                armatura: item.armatura || '',
                applicazione: item.applicazione || '',
                riepilogo: item.descrizione || '',
                stratigrafiaDescrizione: item.stratigrafia_descrizione || '',
                stratigrafiaFasi: fasi,
                fotoPrima,
                fotoDopo,
                videoDopo: videoDopo.length > 0 ? videoDopo : undefined,
            };
        });
    } catch {
        return [];
    }
}
