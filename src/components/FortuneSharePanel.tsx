import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Download, Link2, Share2, Sparkles, X } from 'lucide-react';
import type { FortuneTopic, ZodiacSign } from '../data/fortuneData';
import { useLanguage } from '../i18n/LanguageContext';

interface FortuneSharePanelProps {
  open: boolean;
  sign: ZodiacSign;
  topic: FortuneTopic;
  onClose: () => void;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  isEn: boolean
): string[] {
  const units = isEn ? text.split(' ') : Array.from(text);
  const sep = isEn ? ' ' : '';
  const lines: string[] = [];
  let line = '';
  for (const u of units) {
    const test = line ? `${line}${sep}${u}` : u;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = u;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function renderSharePoster(
  sign: ZodiacSign,
  topic: FortuneTopic,
  isEn: boolean
): Promise<{ dataUrl: string; blob: Blob } | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('poster load failed'));
      img.src = sign.poster;
    });

    const W = 900;
    const posterH = 1140;
    const footerH = 320;
    const H = posterH + footerH;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Deep obsidian card background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#070e29');
    bgGrad.addColorStop(1, '#0c1842');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Draw top collector artwork (crop top 72% cleanly so poster fills edge-to-edge)
    const scale = Math.max(W / img.width, posterH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = (W - dw) / 2;
    const dy = (posterH - dh) * 0.35;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, posterH);
    ctx.clip();
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();

    // Smooth bottom blend into quote panel
    const fadeGrad = ctx.createLinearGradient(0, posterH - 180, 0, posterH + 10);
    fadeGrad.addColorStop(0, 'rgba(7, 14, 41, 0)');
    fadeGrad.addColorStop(1, '#091335');
    ctx.fillStyle = fadeGrad;
    ctx.fillRect(0, posterH - 180, W, 190);

    // Subtle divider line
    const lineGrad = ctx.createLinearGradient(56, 0, W - 56, 0);
    lineGrad.addColorStop(0, 'rgba(255, 228, 77, 0.7)');
    lineGrad.addColorStop(0.5, 'rgba(255, 166, 173, 0.85)');
    lineGrad.addColorStop(1, 'rgba(11, 224, 139, 0.7)');
    ctx.fillStyle = lineGrad;
    ctx.fillRect(56, posterH + 10, W - 112, 3);

    // Eyebrow badge
    ctx.fillStyle = '#ffa6ad';
    ctx.font = '700 22px "NewPlay Space", "NewPlay Noto SC", sans-serif';
    ctx.fillText(
      isEn
        ? `PLAI ZODIAC FORTUNE · ${sign.en} / ${topic.label.toUpperCase()}`
        : `普莱十二星座幸运签 · ${sign.fullName} / ${topic.label}`,
      56,
      posterH + 58
    );

    // Main Fortune Title
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px "NewPlay Space", "NewPlay Noto SC", sans-serif';
    ctx.fillText(topic.title, 56, posterH + 114, W - 112);

    // Fortune Verse (wrapped)
    ctx.fillStyle = '#d7e6ff';
    ctx.font = '500 26px "NewPlay Space", "NewPlay Noto SC", sans-serif';
    const verseLines = wrapText(ctx, topic.verse, W - 112, isEn).slice(0, 2);
    verseLines.forEach((line, idx) => {
      ctx.fillText(line, 56, posterH + 166 + idx * 38);
    });

    // Bottom Brand & URL
    ctx.fillStyle = '#0be08b';
    ctx.font = '700 22px "NewPlay Space", sans-serif';
    ctx.fillText('NewPlay, Play New.', 56, H - 36);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.textAlign = 'right';
    ctx.font = '600 20px "NewPlay Space", sans-serif';
    ctx.fillText('v2-preview.newplay.game', W - 56, H - 36);
    ctx.textAlign = 'left';

    const dataUrl = canvas.toDataURL('image/png', 0.94);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png')
    );
    return { dataUrl, blob };
  } catch {
    return null;
  }
}

export function FortuneSharePanel({ open, sign, topic, onClose }: FortuneSharePanelProps) {
  const { lang, isEn } = useLanguage();
  const [wechatMode, setWechatMode] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [compositeUrl, setCompositeUrl] = useState<string | null>(null);
  const [compositeBlob, setCompositeBlob] = useState<Blob | null>(null);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?lang=${lang}#top`
      : `https://v2-preview.newplay.game/?lang=${lang}`;

  const shareText = isEn
    ? `✨ I drew my ${sign.fullName} Plai Zodiac Fortune: "${topic.title}" — ${topic.verse} Draw yours on NewPlay!`
    : `✨ 我在 NewPlay 抽到了【${sign.fullName} · 普莱幸运签】「${topic.title}」—— ${topic.verse} 快来抽你的今日星座签！`;

  useEffect(() => {
    if (!open) {
      setWechatMode(false);
      setStatusMsg('');
      setCopiedLink(false);
      return;
    }
    let alive = true;
    renderSharePoster(sign, topic, isEn).then((res) => {
      if (!alive || !res) return;
      setCompositeUrl(res.dataUrl);
      setCompositeBlob(res.blob);
    });
    return () => {
      alive = false;
    };
  }, [open, sign, topic, isEn]);

  const twitterHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    shareText
  )}&url=${encodeURIComponent(shareUrl)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl
  )}&quote=${encodeURIComponent(shareText)}`;
  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(
    shareUrl
  )}&text=${encodeURIComponent(shareText)}`;

  function copyShareCaption() {
    navigator.clipboard?.writeText(`${shareText}\n${shareUrl}`).catch(() => {});
    setCopiedLink(true);
    setStatusMsg(
      isEn
        ? 'Fortune quote & link copied to clipboard!'
        : '已复制签语与链接，粘贴即可分享！'
    );
    window.setTimeout(() => setCopiedLink(false), 2200);
  }

  function downloadComposite() {
    if (compositeUrl) {
      const a = document.createElement('a');
      a.href = compositeUrl;
      a.download = isEn
        ? `NewPlay-Fortune-${sign.en}.png`
        : `NewPlay-普莱幸运签-${sign.fullName}.png`;
      a.click();
      setStatusMsg(
        isEn
          ? 'Composite fortune poster saved! Ready to post anywhere.'
          : '高清带签语分享海报已保存！可直接发朋友圈或社交平台。'
      );
      return;
    }
    const a = document.createElement('a');
    a.href = sign.poster;
    a.download = isEn ? `NewPlay-Fortune-${sign.en}.webp` : `NewPlay-普莱幸运签-${sign.fullName}.webp`;
    a.click();
  }

  async function handleNativeShare() {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        if (compositeBlob && navigator.canShare) {
          const file = new File(
            [compositeBlob],
            isEn ? `NewPlay-Fortune-${sign.en}.png` : `NewPlay-Plai-${sign.en}.png`,
            { type: 'image/png' }
          );
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: isEn ? 'NewPlay Plai Zodiac Fortune' : 'NewPlay 普莱十二星座幸运签',
              text: shareText,
              url: shareUrl,
              files: [file],
            });
            return;
          }
        }
        await navigator.share({
          title: isEn ? 'NewPlay Plai Zodiac Fortune' : 'NewPlay 普莱十二星座幸运签',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    }
    copyShareCaption();
  }

  function openWeChatGuide() {
    navigator.clipboard?.writeText(`${shareText}\n${shareUrl}`).catch(() => {});
    setWechatMode(true);
    setStatusMsg(
      isEn
        ? 'Quote copied! Save the poster below and share in WeChat Moments or chat.'
        : '已自动复制签语！保存下方高清签图，即可在微信发给好友或分享朋友圈。'
    );
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          data-fortune-share-panel
          className="absolute inset-0 z-40 flex items-center justify-center bg-[#04091d]/82 p-4 backdrop-blur-xl"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
            className="relative max-h-[86vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-[28px] border border-white/18 bg-gradient-to-b from-[#122055] via-[#0c163d] to-[#08102d] p-5 text-white shadow-[0_32px_90px_rgba(0,0,0,0.8)] sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-[#ffe44d] to-[#ffa6ad] text-[#08102d]">
                  <Share2 className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="text-sm font-black sm:text-base">
                    {isEn ? 'Share Your Zodiac Fortune' : '分享你的星座幸运签'}
                  </h4>
                  <p className="text-[11px] text-blue-100/70">
                    {isEn
                      ? `${sign.fullName} · "${topic.title}"`
                      : `${sign.fullName} · 「${topic.title}」`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? 'Close share menu' : '关闭分享面板'}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white transition hover:bg-[#ffa6ad] hover:text-[#08102d]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {wechatMode ? (
              <div className="mt-4">
                <div className="mx-auto max-w-[230px] overflow-hidden rounded-2xl border border-[#07c160]/50 bg-[#070e29] shadow-[0_18px_45px_rgba(7,193,96,0.22)]">
                  <img
                    src={compositeUrl || sign.poster}
                    alt={isEn ? 'WeChat Shareable Fortune Poster' : '微信分享高清幸运签图'}
                    className="w-full object-cover"
                  />
                </div>
                <p className="mt-3 rounded-xl border border-[#07c160]/35 bg-[#07c160]/12 px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#b5f8d2]">
                  {isEn
                    ? 'Caption copied! Save the composite poster below, then open WeChat to send to friends or Moments.'
                    : '已复制签语文案！点击保存下方合成海报（手机端可长按保存），打开微信即可发给好友或朋友圈。'}
                </p>
                <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={downloadComposite}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#07c160] py-2.5 text-xs font-black text-white shadow-lg transition hover:brightness-110"
                  >
                    <Download className="h-4 w-4" />
                    <span>{isEn ? 'Save Poster' : '保存分享签图'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWechatMode(false)}
                    className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-white/18 bg-white/8 py-2.5 text-xs font-bold text-white transition hover:bg-white/15"
                  >
                    {isEn ? 'Other Platforms' : '其他平台'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Preview Quote + Mini Composite Card */}
                <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-white/12 bg-white/[0.05] p-3">
                  <img
                    src={compositeUrl || sign.poster}
                    alt=""
                    className="h-20 w-14 shrink-0 rounded-xl border border-white/20 object-cover shadow-md"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#ffe44d]">
                      <Sparkles className="h-3 w-3" />
                      {isEn ? 'POSTER + QUOTE READY' : '签图 + 签语已就绪'}
                    </span>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-blue-50/90">
                      {shareText}
                    </p>
                  </div>
                </div>

                {/* 4 Major Social Media Platforms Grid */}
                <div className="mt-4 grid grid-cols-4 gap-2.5">
                  <a
                    href={twitterHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-share-platform="twitter"
                    className="group flex flex-col items-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.05] p-3 transition hover:-translate-y-0.5 hover:border-white/40 hover:bg-black/60"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white ring-1 ring-white/20">
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    </span>
                    <span className="text-[11px] font-bold text-blue-50">X / Twitter</span>
                  </a>

                  <a
                    href={facebookHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-share-platform="facebook"
                    className="group flex flex-col items-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.05] p-3 transition hover:-translate-y-0.5 hover:border-[#1877f2] hover:bg-[#1877f2]/20"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1877f2] text-white">
                      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                        <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z" />
                      </svg>
                    </span>
                    <span className="text-[11px] font-bold text-blue-50">Facebook</span>
                  </a>

                  <a
                    href={telegramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-share-platform="telegram"
                    className="group flex flex-col items-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.05] p-3 transition hover:-translate-y-0.5 hover:border-[#26a5e4] hover:bg-[#26a5e4]/20"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#26a5e4] text-white">
                      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                        <path d="M21.944 4.107c.294-1.23-.462-1.714-1.267-1.412L2.52 9.696c-1.238.497-1.22 1.188-.224 1.495l4.647 1.45 10.793-6.809c.509-.308.976-.142.592.198l-8.742 7.89-.33 4.922c.483 0 .695-.221.966-.483l2.318-2.254 4.822 3.561c.889.49 1.528.238 1.749-.824l3.833-14.735z" />
                      </svg>
                    </span>
                    <span className="text-[11px] font-bold text-blue-50">Telegram</span>
                  </a>

                  <button
                    type="button"
                    onClick={openWeChatGuide}
                    data-share-platform="wechat"
                    className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.05] p-3 transition hover:-translate-y-0.5 hover:border-[#07c160] hover:bg-[#07c160]/20"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#07c160] text-white">
                      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                        <path d="M9.5 4C5.36 4 2 6.86 2 10.4c0 1.98 1.07 3.75 2.75 4.92l-.68 2.38 2.47-1.27c.91.26 1.91.4 2.96.4.32 0 .64-.02.95-.05a5.6 5.6 0 0 1-.25-1.66c0-3.32 3.04-6.02 6.8-6.02.35 0 .69.03 1.02.07C17.4 6.21 13.84 4 9.5 4zm-2.4 5.2a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm4.8 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2zM17 10.6c-3.31 0-6 2.24-6 5s2.69 5 6 5c.85 0 1.66-.15 2.39-.42l2.03 1.04-.55-1.95C22.17 18.33 23 17.04 23 15.6c0-2.76-2.69-5-6-5zm-2 4.3a.85.85 0 1 1 0-1.7.85.85 0 0 1 0 1.7zm4 0a.85.85 0 1 1 0-1.7.85.85 0 0 1 0 1.7z" />
                      </svg>
                    </span>
                    <span className="text-[11px] font-bold text-blue-50">
                      {isEn ? 'WeChat' : '微信'}
                    </span>
                  </button>
                </div>

                {/* Composite Poster Download + Native Share / Copy */}
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={downloadComposite}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ffe44d] to-[#ffa6ad] py-2.5 text-xs font-black text-[#08102d] shadow-lg transition hover:brightness-105"
                  >
                    <Download className="h-4 w-4" />
                    <span>{isEn ? 'Save Share Poster' : '保存合成分享图'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/18 bg-white/8 py-2.5 text-xs font-bold text-white transition hover:border-[#0be08b] hover:bg-white/14"
                  >
                    <Share2 className="h-4 w-4 text-[#0be08b]" />
                    <span>{isEn ? 'More Apps' : '系统分享'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={copyShareCaption}
                  className="mt-2.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] py-2.5 text-xs font-bold text-blue-100 transition hover:bg-white/12 hover:text-white"
                >
                  {copiedLink ? (
                    <Check className="h-4 w-4 text-[#0be08b]" />
                  ) : (
                    <Link2 className="h-4 w-4" />
                  )}
                  <span>
                    {copiedLink
                      ? isEn
                        ? 'Copied Quote & Link!'
                        : '已复制签语与链接!'
                      : isEn
                      ? 'Copy Quote & Share Link'
                      : '复制签语与分享链接'}
                  </span>
                </button>
              </>
            )}

            {statusMsg && (
              <p
                role="status"
                className="mt-3 text-center text-[11px] font-semibold text-[#a8f5d5]"
              >
                {statusMsg}
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
