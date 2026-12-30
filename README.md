# WebDoctor — Mavronex Website Health Checker

**WebDoctor** হলো Mavronex Solutions-এর জন্য তৈরি একটি ফ্রি ওয়েবসাইট হেলথ চেকার ও লিড জেনারেশন ওয়েব অ্যাপ। যে কেউ তার ওয়েবসাইটের URL দিয়ে সহজ বাংলায় জানতে পারবেন তার সাইটের **Speed**, **HTTPS**, **Mobile View**, **SEO**, **Server Response Time (TTFB)** এবং **Security Headers**-এর অবস্থা।

---

## ১. লোকাল কম্পিউটারে চালানোর নিয়ম

১. প্রজেক্ট ফোল্ডারে ডিপেন্ডেন্সি ইনস্টল করুন:
```bash
npm install
```

২. `.env.example` কপি করে `.env.local` বানান:
```bash
cp .env.example .env.local
```

৩. নিচের Environment Variable গুলো `.env.local`-এ বসান:
- `DATABASE_URL` — Neon PostgreSQL কানেকশন স্ট্রিং
- `PAGESPEED_API_KEY` — Google PageSpeed Insights API কী
- `ADMIN_PASSWORD` — `/admin` পেজে লগইন করার শক্তিশালী পাসওয়ার্ড
- `ADMIN_SESSION_SECRET` — (ঐচ্ছিক) অন্তত ১৬ অক্ষরের র‍্যান্ডম স্ট্রিং
- `GEMINI_API_KEY` বা `GROQ_API_KEY` — (ঐচ্ছিক) AI দিয়ে ব্যক্তিগত বাংলা সারাংশ তৈরির জন্য। না থাকলে বা লিমিট শেষ হলে অটোমেটিক বিল্ট-ইন বাংলা সারাংশ দেখাবে।

৪. ডাটাবেস টেবিল তৈরি করুন (Neon সেটআপের পর):
```bash
npx drizzle-kit push
```

৫. ডেভেলপমেন্ট সার্ভার চালু করুন:
```bash
npm run dev
```
ব্রাউজারে খুলুন: `http://localhost:3000` (অ্যাডমিন প্যানেল: `http://localhost:3000/admin`)।

---

## ২. ফ্রি Google PageSpeed Insights API Key নেওয়ার নিয়ম (ধাপে ধাপে)

১. [Google Cloud Console](https://console.cloud.google.com/)-এ Google অ্যাকাউন্ট দিয়ে লগইন করুন।
২. উপরের Project Dropdown থেকে **New Project** তৈরি করুন (যেমন: `WebDoctor`)।
৩. বাম মেনু থেকে **APIs & Services → Library**-এ যান।
৪. সার্চ করুন **PageSpeed Insights API** এবং **Enable** বাটনে ক্লিক করুন।
৫. এরপর **APIs & Services → Credentials**-এ যান।
৬. **+ Create Credentials → API key** ক্লিক করুন।
৭. (সুরক্ষার জন্য) API key-তে ক্লিক করে **API restrictions** থেকে শুধু `PageSpeed Insights API` সিলেক্ট করে Save করুন।
৮. কপি করা কী-টি `.env.local` এবং Vercel-এ `PAGESPEED_API_KEY` হিসেবে বসান।

*(কোনো পেমেন্ট/কার্ড ছাড়াই ফ্রি কোটা পাওয়া যায়।)*

---

## ৩. ফ্রি Neon PostgreSQL ডাটাবেস তৈরির নিয়ম

১. [neon.tech](https://neon.tech/)-এ গিয়ে ফ্রি অ্যাকাউন্ট খুলুন।
২. **Create a project** ক্লিক করুন (নাম দিন `webdoctor`, Region হিসেবে Singapore `ap-southeast-1` দিলে বাংলাদেশ থেকে দ্রুত হবে)।
৩. Dashboard থেকে **Connection string** কপি করুন (`postgresql://...?sslmode=require`)।
৪. এটি `.env.local` এবং Vercel-এ `DATABASE_URL` হিসেবে বসান।
৫. টার্মিনালে চালান:
```bash
npx drizzle-kit push
```
এতে `leads` টেবিল তৈরি হয়ে যাবে।

---

## ৪. নিজের Mavronex লিংক পরিবর্তন করা

Facebook পেজ, WhatsApp নম্বর ও ওয়েবসাইট লিংক এক জায়গা থেকে পরিবর্তন করুন:
- `src/config/site.config.ts`

---

## ৫. Vercel-এ Deploy করার নিয়ম

১. কোডটি GitHub-এ push করুন (মনে রাখবেন `.env.local` যেন commit না হয় — `.gitignore`-এ আগে থেকেই আছে)।
২. [vercel.com](https://vercel.com/)-এ লগইন করে **Add New → Project** থেকে আপনার GitHub রিপো সিলেক্ট করুন।
৩. **Environment Variables** সেকশনে নিচের মানগুলো যোগ করুন:
   - `DATABASE_URL`
   - `PAGESPEED_API_KEY`
   - `ADMIN_PASSWORD`
   - `ADMIN_SESSION_SECRET` (ঐচ্ছিক)
   - `GEMINI_API_KEY` (ঐচ্ছিক)
   - `GROQ_API_KEY` (ঐচ্ছিক)
৪. **Deploy** বাটনে ক্লিক করুন।

---

## ৬. নিরাপত্তা ও রেট লিমিট
- **SSRF Protection:** `localhost`, প্রাইভেট IP, মেটাডেটা ঠিকানা ও নন-http(s) URL ব্লক করা হয় (DNS যাচাই ও redirect hop সহ)।
- **Rate Limit:** প্রতি IP প্রতি ঘণ্টায় সর্বোচ্চ ৫টি চেক, ১০টি লিড সাবমিশন এবং ১৫ মিনিটে সর্বোচ্চ ১০ বার অ্যাডমিন লগইন চেষ্টা।
- **Admin Security:** `httpOnly`, HMAC-signed সেশন কুকি এবং `timingSafeEqual` পাসওয়ার্ড যাচাই।
- **Privacy:** যারা লিড ফর্ম পূরণ করে সম্মতি দেবেন শুধু তাদের তথ্যই ডাটাবেসে সংরক্ষণ করা হয়।

---

## ৭. Playwright টেস্ট চালানো
```bash
npx playwright test
```
মোবাইল (360px) ও ডেস্কটপ ভিউয়ে সব ফ্লো ও স্ক্রিনশট যাচাই করা যাবে (`tests/` ফোল্ডারে স্ক্রিপ্ট আছে)।
