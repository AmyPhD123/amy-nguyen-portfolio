const youtubeIdPattern = /^[A-Za-z0-9_-]{11}$/;

function parseHttpsUrl(url: string): URL | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * HTTPS Facebook Reels, Videos, Watch, and shared video URLs.
 * Keep in sync with the Facebook pattern in public/admin/config.yml.
 */
export function isFacebookVideoUrl(url: string): boolean {
  const parsed = parseHttpsUrl(url);
  if (!parsed) return false;

  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname;

  if (host === 'fb.watch') {
    return /^\/[A-Za-z0-9_-]+\/?$/.test(pathname);
  }

  const isFacebookHost =
    host === 'facebook.com' ||
    host === 'www.facebook.com' ||
    host === 'm.facebook.com' ||
    host === 'web.facebook.com';
  if (!isFacebookHost) return false;

  if (/^\/(?:reels?|share\/r)\/[A-Za-z0-9_-]+\/?$/.test(pathname)) return true;
  if (/^\/share\/v\/[A-Za-z0-9_-]+\/?$/.test(pathname)) return true;

  if (/^\/watch\/?$/.test(pathname)) {
    return /^[0-9]+$/.test(parsed.searchParams.get('v') ?? '');
  }

  if (/^(?:\/[A-Za-z0-9._-]+)?\/video\.php\/?$/.test(pathname)) {
    return /^[0-9]+$/.test(parsed.searchParams.get('v') ?? '');
  }

  return /^\/(?:(?:groups\/[A-Za-z0-9._-]+|[A-Za-z0-9._-]+)\/)?videos\/(?:[A-Za-z0-9._-]+\/)?[0-9]+\/?$/.test(
    pathname,
  );
}

/**
 * HTTPS YouTube, Vimeo, and Facebook video URLs. Keep in sync with the videoUrl
 * pattern in public/admin/config.yml.
 */
export function isSupportedVideoUrl(url: string): boolean {
  const parsed = parseHttpsUrl(url);
  if (!parsed) return false;

  const host = parsed.hostname.toLowerCase();

  if (host === 'youtu.be') {
    const id = parsed.pathname.replace(/^\//, '').replace(/\/$/, '');
    return youtubeIdPattern.test(id);
  }

  if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') {
    if (parsed.pathname === '/watch') {
      return youtubeIdPattern.test(parsed.searchParams.get('v') ?? '');
    }
    const match = parsed.pathname.match(/^\/shorts\/([^/]+)\/?$/);
    return Boolean(match && youtubeIdPattern.test(match[1]));
  }

  if (host === 'vimeo.com' || host === 'www.vimeo.com') {
    return /^\/[0-9]+(?:\/[A-Za-z0-9]+)?\/?$/.test(parsed.pathname);
  }

  if (host === 'player.vimeo.com') {
    return /^\/video\/[0-9]+\/?$/.test(parsed.pathname);
  }

  return isFacebookVideoUrl(url);
}
