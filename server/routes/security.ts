import net from 'node:net';
import { Router, type Request, type Response } from 'express';

export const securityRouter = Router();

const VPN_KEYWORDS = [
  'nordvpn',
  'expressvpn',
  'surfshark',
  'protonvpn',
  'proton ag',
  'mullvad',
  'private internet access',
  'cyberghost',
  'ipvanish',
  'windscribe',
  'hotspot shield',
  'tunnelbear',
  'vyprvpn',
  'cloudflare warp',
  'tor exit',
  'm247',
  'digitalocean',
  'linode',
  'akamai connected cloud',
  'vultr',
  'choopa',
  'hetzner',
  'ovh',
  'contabo',
  'datacamp',
  'tzulo',
  'leaseweb',
  'psychz',
  'hostwinds',
];

function extractClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
    ? forwarded.split(',')[0]
    : req.socket?.remoteAddress || '';

  const trimmed = raw.trim();
  // Strip IPv4-mapped IPv6 prefix (e.g. ::ffff:127.0.0.1)
  return trimmed.startsWith('::ffff:') ? trimmed.slice(7) : trimmed;
}

function isPrivateOrLoopbackIp(ip: string): boolean {
  if (!ip) return true;
  if (ip === '::1' || ip === '127.0.0.1' || ip === '0.0.0.0') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('169.254.')) return true;
  if (ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) return true;
  if (ip.startsWith('172.')) {
    const second = Number(ip.split('.')[1]);
    if (Number.isInteger(second) && second >= 16 && second <= 31) return true;
  }
  return false;
}

function hasVpnKeyword(value?: string): boolean {
  const hay = (value || '').toLowerCase();
  if (!hay) return false;
  return VPN_KEYWORDS.some((kw) => hay.includes(kw));
}

async function fetchWithTimeout(url: string, timeoutMs = 4000): Promise<globalThis.Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
  } finally {
    clearTimeout(id);
  }
}

securityRouter.get('/security/check-vpn', async (req: Request, res: Response) => {
  const clientIp = extractClientIp(req);

  if (net.isIP(clientIp) === 0 || isPrivateOrLoopbackIp(clientIp)) {
    res.json({
      vpnDetected: false,
      isProxy: false,
      isHosting: false,
      checked: true,
      ipCountry: '',
      isp: 'Local Network',
      reason: 'local_network',
    });
    return;
  }

  // Primary lookup: ip-api.com (proxy & hosting flags)
  try {
    const resp = await fetchWithTimeout(
      `http://ip-api.com/json/${encodeURIComponent(
        clientIp
      )}?fields=status,country,countryCode,isp,org,as,proxy,hosting`
    );
    if (resp.ok) {
      const data = (await resp.json()) as {
        status?: string;
        country?: string;
        countryCode?: string;
        isp?: string;
        org?: string;
        as?: string;
        proxy?: boolean;
        hosting?: boolean;
      };
      if (data.status === 'success') {
        const keywordMatch =
          hasVpnKeyword(data.isp) || hasVpnKeyword(data.org) || hasVpnKeyword(data.as);
        const isProxy = Boolean(data.proxy);
        const isHosting = Boolean(data.hosting);
        const vpnDetected = isProxy || isHosting || keywordMatch;

        res.json({
          vpnDetected,
          isProxy,
          isHosting,
          checked: true,
          ipCountry: data.countryCode || data.country || '',
          isp: data.isp || data.org || '',
          reason: isProxy
            ? 'proxy_detected'
            : isHosting
            ? 'hosting_ip_detected'
            : keywordMatch
            ? 'vpn_provider_detected'
            : 'clean',
        });
        return;
      }
    }
  } catch {
    // Fall through to secondary lookup
  }

  // Secondary fallback: ipwho.is
  try {
    const resp = await fetchWithTimeout(`https://ipwho.is/${encodeURIComponent(clientIp)}`);
    if (resp.ok) {
      const data = (await resp.json()) as {
        success?: boolean;
        country_code?: string;
        connection?: { isp?: string; org?: string };
        security?: { vpn?: boolean; proxy?: boolean; tor?: boolean; hosting?: boolean };
      };
      if (data.success !== false) {
        const ispText = data.connection?.isp || '';
        const orgText = data.connection?.org || '';
        const sec = data.security || {};
        const keywordMatch = hasVpnKeyword(ispText) || hasVpnKeyword(orgText);
        const isProxy = Boolean(sec.vpn || sec.proxy || sec.tor);
        const isHosting = Boolean(sec.hosting);
        const vpnDetected = isProxy || isHosting || keywordMatch;

        res.json({
          vpnDetected,
          isProxy,
          isHosting,
          checked: true,
          ipCountry: data.country_code || '',
          isp: ispText || orgText,
          reason: isProxy
            ? 'proxy_detected'
            : isHosting
            ? 'hosting_ip_detected'
            : keywordMatch
            ? 'vpn_provider_detected'
            : 'clean',
        });
        return;
      }
    }
  } catch {
    // Fail open if external lookup services are temporarily unreachable
  }

  res.json({
    vpnDetected: false,
    isProxy: false,
    isHosting: false,
    checked: false,
    ipCountry: '',
    isp: '',
    reason: 'lookup_unavailable',
  });
});
