export interface VpnCheckResult {
  vpnDetected: boolean;
  isProxy: boolean;
  isHosting: boolean;
  checked: boolean;
  ipCountry: string;
  isp: string;
  reason: string;
}

const CACHE_TTL_MS = 3 * 60 * 1000;
let cachedResult: { data: VpnCheckResult; at: number } | null = null;

export async function checkVpnStatus(force = false): Promise<VpnCheckResult> {
  if (!force && cachedResult && Date.now() - cachedResult.at < CACHE_TTL_MS) {
    return cachedResult.data;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 6000);

  try {
    const resp = await fetch('/api/security/check-vpn', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) {
      throw new Error(`VPN check HTTP ${resp.status}`);
    }
    const json = (await resp.json()) as Partial<VpnCheckResult>;
    const normalized: VpnCheckResult = {
      vpnDetected: Boolean(json.vpnDetected),
      isProxy: Boolean(json.isProxy),
      isHosting: Boolean(json.isHosting),
      checked: Boolean(json.checked),
      ipCountry: typeof json.ipCountry === 'string' ? json.ipCountry : '',
      isp: typeof json.isp === 'string' ? json.isp : '',
      reason: typeof json.reason === 'string' ? json.reason : 'clean',
    };
    cachedResult = { data: normalized, at: Date.now() };
    return normalized;
  } catch {
    return {
      vpnDetected: false,
      isProxy: false,
      isHosting: false,
      checked: false,
      ipCountry: '',
      isp: '',
      reason: 'check_failed',
    };
  } finally {
    window.clearTimeout(timeout);
  }
}
