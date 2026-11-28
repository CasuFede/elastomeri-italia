/**
 * auth-utils.ts - Utility condivise per gestione password, icone SVG DOM-safe e validazione
 */

export const PASSWORD_MIN_LENGTH = 10;

export interface PasswordValidationResult {
    isValid: boolean;
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    matchesConfirm?: boolean;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Crea un elemento SVG in modo sicuro via DOM API (zero innerHTML).
 */
export function createSvgIcon(
    paths: string[],
    className = 'w-4 h-4',
    strokeWidth = '2',
    viewBox = '0 0 24 24'
): SVGSVGElement {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('aria-hidden', 'true');
    for (const d of paths) {
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('stroke-linejoin', 'round');
        path.setAttribute('stroke-width', strokeWidth);
        path.setAttribute('d', d);
        svg.appendChild(path);
    }
    return svg;
}

export function createEyeIcon(open: boolean, className = 'w-4 h-4 text-zinc-400 hover:text-zinc-200 transition'): SVGSVGElement {
    if (open) {
        return createSvgIcon(
            [
                'M15 12a3 3 0 11-6 0 3 3 0 016 0z',
                'M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z',
            ],
            className
        );
    }
    return createSvgIcon(
        [
            'M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18',
        ],
        className
    );
}

/**
 * Valida i requisiti di sicurezza di una password (allineata al backend: min 10 caratteri).
 */
export function validatePasswordSecurity(
    pwd: string,
    confirmPwd?: string,
    minLen: number = PASSWORD_MIN_LENGTH
): PasswordValidationResult {
    const minLength = pwd.length >= minLen;
    const hasUpper = /[A-Z]/.test(pwd);
    const hasLower = /[a-z]/.test(pwd);
    const hasNumber = /[0-9]/.test(pwd);
    const matchesConfirm = confirmPwd !== undefined ? confirmPwd.length > 0 && pwd === confirmPwd : true;

    const isValid = minLength && hasUpper && hasLower && hasNumber && matchesConfirm;

    return {
        isValid,
        minLength,
        hasUpper,
        hasLower,
        hasNumber,
        matchesConfirm,
    };
}

/**
 * Genera una password sicura lato client garantendo maiuscola, minuscola, numero e simbolo.
 */
export function generateRandomPassword(length: number = 14): string {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const digits = '23456789';
    const symbols = '!@#$%*-_';
    const all = upper + lower + digits + symbols;
    const pick = (pool: string) => {
        const arr = new Uint32Array(1);
        crypto.getRandomValues(arr);
        return pool[arr[0] % pool.length];
    };
    const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
    for (let i = chars.length; i < length; i++) {
        chars.push(pick(all));
    }
    const rand = new Uint32Array(chars.length);
    crypto.getRandomValues(rand);
    for (let i = chars.length - 1; i > 0; i--) {
        const j = rand[i] % (i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
}

/**
 * Attiva il toggle visibilità password (mostra/nascondi) su un campo input senza innerHTML.
 */
export function setupPasswordToggle(inputId: string, buttonId: string): void {
    const input = document.getElementById(inputId) as HTMLInputElement | null;
    const button = document.getElementById(buttonId) as HTMLButtonElement | null;
    if (!input || !button) return;

    const renderIcon = (isPassword: boolean) => {
        button.replaceChildren(createEyeIcon(isPassword));
        const newTitle = isPassword ? 'Mostra password' : 'Nascondi password';
        button.setAttribute('title', newTitle);
        button.setAttribute('aria-label', newTitle);
    };

    renderIcon(input.type === 'password');

    button.addEventListener('click', (e) => {
        e.preventDefault();
        const nextIsPassword = input.type !== 'password';
        input.type = nextIsPassword ? 'password' : 'text';
        renderIcon(nextIsPassword);
        input.focus();
    });
}
