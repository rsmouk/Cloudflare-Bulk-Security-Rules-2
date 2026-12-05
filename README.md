# Cloudflare Bulk Security Rules

تطبيق Next.js بصفحة واحدة لتطبيق قواعد WAF المخصصة على مناطق Cloudflare دفعة واحدة.

## الميزات

- إدخال API Token أو Global API Key (في الذاكرة فقط — بدون تخزين)
- عرض كل المواقع (Zones) مع بحث وتحديد جماعي
- إنشاء Custom Security Rule وتطبيقها على المواقع المحددة
- عرض وحذف القواعد الحالية لكل موقع

## التشغيل المحلي

```bash
npm install
npm run dev
```

افتح [http://localhost:3000](http://localhost:3000)

## الربط مع Cloudflare عبر GitHub

1. في Cloudflare Dashboard → **Workers & Pages** → **Create** → **Workers** (أو Import from Git)
2. اربط المستودع: `rsmouk/Cloudflare-Bulk-Security-Rules`
3. إعدادات البناء المقترحة:
   - **Build command:** `npx opennextjs-cloudflare build`
   - **Deploy command / framework:** OpenNext / Cloudflare Workers
4. تأكد من تفعيل `nodejs_compat` (موجود في `wrangler.jsonc`)

أو من الجهاز محلياً:

```bash
npx wrangler login
npm run deploy
```

يتطلب Node.js 22+ لـ Wrangler / OpenNext.

## صلاحيات التوكن المطلوبة

- Zone → Zone → Read
- Zone → Zone WAF → Edit
