import { chromium, type Browser, type Page } from 'playwright';

interface Session {
  sessionId: string;
  browser: Browser | null;
  page: Page | null;
  screenshotTimer: ReturnType<typeof setTimeout> | null;
  onFrame: ((jpegBase64: string) => void) | null;
  destroyed: boolean;
}

// Pool des sessions actives
const sessions = new Map<string, Session>();

// Intervalle entre deux captures (ms) — 8fps
const FRAME_INTERVAL_MS = 125;

/**
 * Crée une nouvelle session : Chromium headless + boucle de captures JPEG
 * @param onFrame callback appelé à chaque frame (base64 JPEG)
 */
export async function createSession(
  sessionId: string,
  onFrame: (jpegBase64: string) => void
): Promise<void> {
  const session: Session = {
    sessionId,
    browser: null,
    page: null,
    screenshotTimer: null,
    onFrame,
    destroyed: false,
  };

  sessions.set(sessionId, session);
  await startBrowser(session);
  startScreenshotLoop(session);
}

/**
 * Lance Chromium headless via Playwright
 */
async function startBrowser(session: Session): Promise<void> {
  console.log(`[session ${session.sessionId}] Lancement de Chromium headless`);

  session.browser = await chromium.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
    ],
  });

  const context = await session.browser.newContext({
    viewport: { width: 1280, height: 720 },
    locale: 'fr-FR',
    userAgent:
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  });

  session.page = await context.newPage();
  await session.page.goto('https://www.google.com');
  console.log(`[session ${session.sessionId}] Navigateur ouvert sur Google`);
}

/**
 * Boucle de captures JPEG à ~8fps
 */
function startScreenshotLoop(session: Session): void {
  async function tick() {
    if (session.destroyed || !session.page || !session.onFrame) return;

    try {
      const buf = await session.page.screenshot({
        type: 'jpeg',
        quality: 70,
        timeout: 2000,
      });
      session.onFrame(buf.toString('base64'));
    } catch {
      // Page en cours de navigation, on saute cette frame
    }

    if (!session.destroyed) {
      session.screenshotTimer = setTimeout(tick, FRAME_INTERVAL_MS);
    }
  }

  tick();
}

/**
 * Navigue vers une URL dans la page de la session
 */
export async function navigateTo(sessionId: string, url: string): Promise<void> {
  const session = sessions.get(sessionId);
  if (!session?.page) throw new Error(`Session ${sessionId} introuvable`);

  console.log(`[session ${sessionId}] Navigation vers ${url}`);
  await session.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
}

/**
 * Retourne la page Playwright d'une session (pour l'agent)
 */
export function getPage(sessionId: string): Page | null {
  return sessions.get(sessionId)?.page ?? null;
}

/**
 * Retourne le contenu textuel visible de la page courante
 */
export async function getPageContext(sessionId: string): Promise<string> {
  const session = sessions.get(sessionId);
  if (!session?.page) return '';

  try {
    const title = await session.page.title();
    const url = session.page.url();
    const bodyText = await session.page.evaluate(() => {
      const elements = document.querySelectorAll(
        'label, input, textarea, select, button, h1, h2, h3, p'
      );
      return Array.from(elements)
        .map((el) => {
          const input = el as HTMLInputElement;
          return input.placeholder
            ? `${el.textContent?.trim()} [placeholder: ${input.placeholder}]`
            : el.textContent?.trim();
        })
        .filter(Boolean)
        .slice(0, 50)
        .join(' | ');
    });

    return `Page: "${title}" | URL: ${url} | Éléments: ${bodyText}`;
  } catch {
    return '';
  }
}

/**
 * Détruit proprement une session
 */
export async function destroySession(sessionId: string): Promise<void> {
  const session = sessions.get(sessionId);
  if (!session) return;

  console.log(`[session ${sessionId}] Fermeture...`);
  session.destroyed = true;
  session.onFrame = null;

  if (session.screenshotTimer) {
    clearTimeout(session.screenshotTimer);
    session.screenshotTimer = null;
  }

  try { await session.browser?.close(); } catch {}

  sessions.delete(sessionId);
  console.log(`[session ${sessionId}] Fermée`);
}
