// Verification-code email via the Cloudflare Email Service `send_email` binding.
// Layout uses nested tables and inline styles so Gmail, Outlook and Apple Mail render it the same.
export type Locale = 'zh' | 'en';
export type CodePurpose = 'login' | 'delete';

type SendEmail = {
  send(message: {
    to: string;
    from: string | { email: string; name: string };
    subject: string;
    html: string;
    text: string;
  }): Promise<{ messageId: string }>;
};

type EmailEnv = { EMAIL?: SendEmail; EMAIL_FROM?: string; GAME_ORIGIN?: string };

const SITE = 'https://newplay.game';
const FONT = `-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei','Segoe UI',Helvetica,Arial,sans-serif`;

const COPY = {
  zh: {
    login: {
      subject: (c: string) => `NewPlay 登录验证码：${c}`,
      title: '登录验证码',
      lead: '你正在登录 NewPlay 游戏账号。在登录窗口输入下面的验证码：',
      accent: ['#3b82f6', '#22b8cf', '#22d3a6'],
    },
    delete: {
      subject: (c: string) => `NewPlay 注销确认码：${c}`,
      title: '注销确认码',
      lead: '你正在注销 NewPlay 游戏账号。注销后，昵称、成绩和游戏积分会被永久删除。确认注销请输入：',
      accent: ['#ff6b8b', '#ff8f6b', '#ffb547'],
    },
    expiry: '10 分钟内有效，只能使用一次',
    ignore: '如果不是你本人操作，忽略这封邮件即可，账号不会有任何变化。',
    never: 'NewPlay 不会向你索要验证码，请不要把它告诉任何人。',
    tagline: '年轻人的数字娱乐空间',
    play: '去玩游戏',
  },
  en: {
    login: {
      subject: (c: string) => `Your NewPlay sign-in code: ${c}`,
      title: 'Your sign-in code',
      lead: 'You are signing in to your NewPlay game account. Enter this code in the sign-in window:',
      accent: ['#3b82f6', '#22b8cf', '#22d3a6'],
    },
    delete: {
      subject: (c: string) => `Your NewPlay deletion code: ${c}`,
      title: 'Confirm account deletion',
      lead: 'You are deleting your NewPlay game account. Your nickname, scores and game points will be removed for good. To confirm, enter:',
      accent: ['#ff6b8b', '#ff8f6b', '#ffb547'],
    },
    expiry: 'Expires in 10 minutes and works once',
    ignore: 'If you did not request this, ignore this email. Nothing will change on your account.',
    never: 'NewPlay will never ask you for this code. Do not share it with anyone.',
    tagline: 'Digital Playground for the Next Gen',
    play: 'Play now',
  },
} as const;

/** Images must load from a public https origin; local dev falls back to the production site. */
const assetOrigin = (origin?: string) => (origin && origin.startsWith('https://') ? origin : SITE);

function accentBar(colors: readonly string[]) {
  const cells = colors.map((c) => `<td width="33%" height="4" bgcolor="${c}" style="background:${c};font-size:0;line-height:0">&nbsp;</td>`).join('');
  // Inset from the card edge: some clients ignore overflow:hidden, so a full-width bar would poke past the rounded corners.
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:0 30px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table></td></tr></table>`;
}

function codeBox(code: string, color: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate">
<tr><td align="center" bgcolor="#0f1f47" style="background:#0f1f47;border:1px solid #2b4c8c;border-radius:18px;padding:22px 8px 20px">
<div style="font-family:'SF Mono',Menlo,Consolas,'Courier New',monospace;font-size:40px;line-height:48px;font-weight:800;letter-spacing:12px;color:#ffffff;padding-left:12px">${code}</div>
<div style="padding-top:10px;font-family:${FONT};font-size:13px;line-height:18px;color:${color};font-weight:700">&#9679;&nbsp;__EXPIRY__</div>
</td></tr></table>`;
}

function render(locale: Locale, purpose: CodePurpose, code: string, origin?: string) {
  const t = COPY[locale];
  const p = t[purpose];
  const img = assetOrigin(origin) + '/assets/email/';
  const text = `${p.title}\n\n${p.lead}\n\n${code}\n\n${t.expiry}\n${t.ignore}\n${t.never}\n\nNewPlay · ${t.tagline}\n${SITE}`;
  const preheader = `${code} · ${t.expiry}`;
  // Only the sign-in mail invites the player back; the deletion mail stays neutral.
  const cta =
    purpose === 'login'
      ? `<tr><td style="padding:24px 30px 30px"><a href="${SITE}" style="display:inline-block;font-family:${FONT};font-size:14px;font-weight:800;color:#051030;background:#0be08b;border-radius:12px;padding:11px 20px;text-decoration:none">${t.play} &rarr;</a></td></tr>`
      : '<tr><td style="padding:0 0 30px;font-size:0;line-height:0">&nbsp;</td></tr>';
  const html = `<!doctype html><html lang="${locale === 'en' ? 'en' : 'zh-CN'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${p.subject(code)}</title></head>
<body style="margin:0;padding:0;background:#050b1a;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#050b1a" style="background:#050b1a"><tr><td align="center" style="padding:36px 14px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px">
<tr><td style="padding:0 6px 18px"><a href="${SITE}" style="text-decoration:none"><img src="${img}newplay-logo-2x.png" width="132" height="31" alt="NewPlay" style="display:block;border:0;width:132px;height:auto"></a></td></tr>
<tr><td bgcolor="#0a1633" style="background:#0a1633;border:1px solid #1d3768;border-radius:26px;overflow:hidden">
${accentBar(p.accent)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr>
<td valign="top" style="padding:30px 8px 0 30px;font-family:${FONT}">
<div style="font-size:26px;line-height:34px;font-weight:800;color:#ffffff">${p.title}</div>
<div style="padding-top:10px;font-size:15px;line-height:24px;color:#b9cbe6">${p.lead}</div>
</td>
<td width="116" valign="bottom" align="right" style="padding:18px 22px 0 0"><img src="${img}plai-2x.png" width="94" height="146" alt="" style="display:block;border:0;width:94px;height:auto"></td>
</tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:18px 30px 0">${codeBox(code, p.accent[2]).replace('__EXPIRY__', t.expiry)}</td></tr>
<tr><td style="padding:22px 30px 0;font-family:${FONT};font-size:13px;line-height:21px;color:#8ea3c6">${t.ignore}<br>${t.never}</td></tr>
${cta}
</table>
</td></tr>
<tr><td align="center" style="padding:22px 10px 0;font-family:${FONT};font-size:12px;line-height:19px;color:#5d7196">NewPlay · ${t.tagline}<br><a href="${SITE}" style="color:#7f95b8;text-decoration:none">newplay.game</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject: p.subject(code), text, html };
}

export function emailReady(env: EmailEnv) {
  return typeof env.EMAIL?.send === 'function' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.EMAIL_FROM || '');
}

export async function sendCode(env: EmailEnv, to: string, locale: Locale, purpose: CodePurpose, code: string) {
  if (!emailReady(env)) throw Error('email_unconfigured');
  const message = render(locale, purpose, code, env.GAME_ORIGIN);
  await env.EMAIL!.send({ to, from: { email: env.EMAIL_FROM!, name: 'NewPlay' }, ...message });
}
