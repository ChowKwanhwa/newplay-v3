import { useLanguage } from '../i18n/LanguageContext';

const ZH = {
  title: '游戏账号隐私说明',
  updated: '更新日期：2026 年 12 月 1 日',
  sections: [
    {
      h: '我们收集什么',
      p: [
        '邮箱地址（仅邮箱验证码账号）：用于发送登录验证码、注销确认码，以及你主动预约的创世节点提醒。',
        '密码（仅昵称密码账号）：服务器只保存加盐后不可逆的密码散列，不保存密码原文。这类账号不绑定邮箱，忘记密码后无法找回。',
        '昵称和普莱头像：头像在注册时随机分配，之后可以自己更换；昵称和头像会显示在排行榜上。',
        '游戏记录：每局的操作记录、分数和获得的游戏积分，用于服务器校验成绩和生成排行榜。',
        '登录状态：浏览器里保存一个只能由服务器读取的登录 Cookie，有效期 7 天。',
        '为了防止刷接口，服务器会把访问 IP 做不可逆的散列后用于一分钟内的频率限制，不单独保存原始 IP。',
      ],
    },
    {
      h: '哪些内容会公开',
      p: ['排行榜只显示昵称、头像和分数。邮箱和密码不会出现在任何公开页面或公开接口中。'],
    },
    {
      h: '年龄要求',
      p: ['创建游戏账号需要年满 18 周岁。注册时需要你确认这一点。'],
    },
    {
      h: '游戏积分',
      p: ['游戏积分只记录在你的游戏账号里，不可兑换、不可转让，也不是钱包余额。'],
    },
    {
      h: '注销账号',
      p: [
        '登录后在“我的账号”页面申请注销。邮箱账号输入发到邮箱的确认码，昵称密码账号输入当前密码。',
        '确认后会立即删除你的昵称、邮箱或密码散列、游戏记录、积分和登录状态，成绩从所有排行榜移除。系统只保留一条不含邮箱和昵称的注销标记，用来确保已注销的账号不会因数据恢复而重新出现。',
      ],
    },
    {
      h: '联系我们',
      p: ['对账号数据有疑问，可以通过官网页脚的官方渠道联系我们。'],
    },
  ],
};

const EN = {
  title: 'Game Account Privacy Notice',
  updated: 'Last updated: 1 December 2026',
  sections: [
    {
      h: 'What we collect',
      p: [
        'Email address (email-code accounts only): to send sign-in codes, account deletion codes and Genesis Nodes reminders you ask for.',
        'Password (nickname-and-password accounts only): the server keeps only a salted one-way hash, never the password itself. These accounts have no email, so a forgotten password cannot be recovered.',
        'Nickname and Plai avatar: the avatar is assigned at random when you sign up and you can change it later. Both are shown on leaderboards.',
        'Game records: the moves, score and game points of each run, used to check scores on our server and build leaderboards.',
        'Sign-in state: a cookie that only our server can read, valid for 7 days.',
        'To stop abuse, the server turns your IP address into a one-way hash for one-minute rate limits. The raw IP is not stored.',
      ],
    },
    { h: 'What is public', p: ['Leaderboards show only nickname, avatar and score. Your email and password never appear on any public page or public API.'] },
    { h: 'Age requirement', p: ['You must be 18 or older to create a game account. You confirm this when you sign up.'] },
    { h: 'Game points', p: ['Game points stay in your game account. They cannot be redeemed or transferred and are not a wallet balance.'] },
    {
      h: 'Deleting your account',
      p: [
        'Sign in, open “My account” and request deletion. Email accounts enter the code we email you; nickname-and-password accounts enter their current password.',
        'Your nickname, email or password hash, game records, points and sessions are deleted right away and your scores leave every leaderboard. We keep only a deletion marker with no email or nickname, so a deleted account cannot come back from a data restore.',
      ],
    },
    { h: 'Contact', p: ['For questions about your account data, reach us through the official channels in the site footer.'] },
  ],
};

export function PrivacyPage() {
  const { isEn } = useLanguage();
  const c = isEn ? EN : ZH;
  return (
    <div className="min-h-screen bg-[#060f2d] pb-24 pt-16 text-white sm:pt-24">
      <article className="mx-auto max-w-3xl px-4 sm:px-6">
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">{c.title}</h1>
        <p className="mt-3 text-sm text-blue-100/55">{c.updated}</p>
        {c.sections.map((s) => (
          <section key={s.h} className="mt-10">
            <h2 className="text-xl font-black text-[#a8f5d5]">{s.h}</h2>
            {s.p.map((p) => (
              <p key={p} className="mt-3 leading-relaxed text-blue-100/80">
                {p}
              </p>
            ))}
          </section>
        ))}
      </article>
    </div>
  );
}
