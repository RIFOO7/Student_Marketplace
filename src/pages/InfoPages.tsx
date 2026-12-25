import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { usePreferences } from '../lib/preferences';

export function InfoPage({ type }: { type: 'help' | 'terms' | 'privacy' | 'guidelines' }) {
  const { language } = usePreferences();
  const isBn = language === 'bn';

  const guidelinesEn = {
    title: 'Community Guidelines',
    intro: 'Simple rules that keep NIRVOR safe, respectful, and trustworthy for every requester and solver.',
    items: [
      {
        q: '1. Be respectful to everyone',
        a: 'Treat fellow students and community members with courtesy in tasks, comments, and private chats. Harassment, bullying, hate speech, intimidation, or abusive language is never allowed.',
      },
      {
        q: '2. Protect privacy & keep accounts honest',
        a: 'Use only your own verified account and avoid impersonating anyone. You can set a unique @username and hide your real name publicly anytime from your Profile. Never share someone else’s phone number, email, student ID, or personal photos without permission.',
      },
      {
        q: '3. Post clear, fair, and lawful tasks',
        a: 'Write honest task titles, scope, realistic budgets (minimum ৳30), deadlines, and locations. Do not change the requirements after assigning a solver unless both sides agree in chat.',
      },
      {
        q: '4. Prohibited tasks & integrity',
        a: 'Scams, spam, exam impersonation, illegal goods or errands, dangerous requests, and harmful or deceptive content are strictly prohibited. Admins may permanently remove any post or comment that breaks these rules.',
      },
      {
        q: '5. Fair payments & token honesty',
        a: 'Requesters pay solvers directly via Cash, bKash, or Nagad after verifying completion proof—never stall or withhold agreed payment. Do not submit fake bKash/Nagad transaction IDs or attempt to farm welcome tokens across multiple accounts.',
      },
      {
        q: '6. Stay safe on campus & during deliveries',
        a: 'Prefer meeting in well-lit, public campus spots such as the Library, Cafeteria, or Main Academic Building. Only enable live GPS sharing while an active delivery is underway, and stop sharing once handed over.',
      },
      {
        q: '7. Communicate clearly & report issues',
        a: 'Keep task agreements and completion proof inside private chat whenever possible. If something feels unsafe, misleading, or unfair, use the Report button or open a Dispute so admins can review the evidence.',
      },
      {
        q: '8. Moderation & enforcement',
        a: 'Depending on the severity of a violation, administrators may remove posts or comments, reverse improperly claimed tokens, issue a warning, temporarily suspend access, or permanently ban an account.',
      },
    ],
  };

  const guidelinesBn = {
    title: 'কমিউনিটি গাইডলাইন',
    intro: 'নির্ভরকে সবার জন্য নিরাপদ, সম্মানজনক এবং বিশ্বাসযোগ্য রাখতে এই সহজ নিয়মগুলো মেনে চলুন।',
    items: [
      {
        q: '১. সবার প্রতি সম্মান বজায় রাখুন',
        a: 'টাস্ক, কমেন্ট এবং প্রাইভেট চ্যাটে সবার সাথে ভদ্র ব্যবহার করুন। হয়রানি, হুমকি, বিদ্বেষমূলক কথা বা অশালীন ভাষা কোনোভাবেই গ্রহণযোগ্য নয়।',
      },
      {
        q: '২. গোপনীয়তা রক্ষা ও সৎ অ্যাকাউন্ট ব্যবহার',
        a: 'নিজের যাচাইকৃত অ্যাকাউন্ট ব্যবহার করুন এবং অন্য কারো পরিচয় নকল করবেন না। চাইলে প্রোফাইল থেকে ইউনিক @username দিয়ে আসল নাম লুকিয়ে রাখতে পারবেন। অনুমতি ছাড়া অন্য কারো ফোন নম্বর, ইমেইল বা আইডি শেয়ার করবেন না।',
      },
      {
        q: '৩. স্পষ্ট ও ন্যায্য টাস্ক পোস্ট করুন',
        a: 'কাজের শিরোনাম, বিবরণ, ন্যায্য বাজেট (সর্বনিম্ন ৳৩০), সময়সীমা এবং স্থান স্পষ্টভাবে লিখুন। সলভার নির্ধারণের পর উভয় পক্ষের সম্মতি ছাড়া কাজের শর্ত বদলাবেন না।',
      },
      {
        q: '৪. নিষিদ্ধ কাজ ও সততা',
        a: 'প্রতারণা, স্প্যাম, পরীক্ষায় অসদুপায়, অবৈধ পণ্য বা কাজ, ঝুঁকিপূর্ণ অনুরোধ এবং ক্ষতিকর কনটেন্ট সম্পূর্ণ নিষিদ্ধ। নিয়ম ভঙ্গকারী যেকোনো পোস্ট বা কমেন্ট অ্যাডমিন স্থায়ীভাবে মুছে দিতে পারেন।',
      },
      {
        q: '৫. সময়মতো পেমেন্ট ও টোকেন সততা',
        a: 'কাজ সঠিকভাবে সম্পন্ন হলে চুক্তি অনুযায়ী ক্যাশ, বিকাশ বা নগদে সরাসরি পেমেন্ট করুন। ভুয়া বিকাশ/নগদ TrxID জমা দেওয়া বা একাধিক অ্যাকাউন্ট খুলে ফ্রি টোকেন নেওয়ার চেষ্টা করবেন না।',
      },
      {
        q: '৬. ক্যাম্পাস ও ডেলিভারি নিরাপত্তা',
        a: 'কাজ হস্তান্তরের জন্য লাইব্রেরি, ক্যাফেটেরিয়া বা মেইন একাডেমিক বিল্ডিংয়ের মতো প্রকাশ্য ও নিরাপদ স্থান বেছে নিন। শুধু চলমান ডেলিভারির সময় লাইভ লোকেশন চালু রাখুন এবং শেষে বন্ধ করুন।',
      },
      {
        q: '৭. স্পষ্ট যোগাযোগ ও রিপোর্টিং',
        a: 'সম্ভব হলে কাজের সব আলোচনা ও প্রমাণ প্রাইভেট চ্যাটে রাখুন। কোনো পোস্ট বা আচরণ সন্দেহজনক মনে হলে সাথে সাথে রিপোর্ট করুন অথবা ডিসপিউট খুলুন।',
      },
      {
        q: '৮. মডারেশন ও ব্যবস্থা গ্রহণ',
        a: 'নিয়ম ভঙ্গের মাত্রা অনুযায়ী অ্যাডমিন পোস্ট বা কমেন্ট মুছে ফেলা, অবৈধ টোকেন বাতিল, সতর্কবার্তা, সাময়িক সাসপেনশন অথবা স্থায়ী নিষেধাজ্ঞার ব্যবস্থা নিতে পারেন।',
      },
    ],
  };

  const content = {
    guidelines: isBn ? guidelinesBn : guidelinesEn,
    help: {
      title: 'Help Center',
      intro: 'Essential rules for posting, applying, tokens, and campus safety on NIRVOR.',
      items: [
        {
          q: 'How does the token economy work?',
          a: '1 token equals ৳1. Every verified university email receives 5 free welcome tokens. Posting a task costs 10% of the budget, and applying to solve a task is completely free (0 tokens). Unused tokens expire after one year and cannot be transferred.',
        },
        {
          q: 'How do workers get paid?',
          a: 'Customers pay workers directly via Cash, bKash, or Nagad. NIRVOR does not hold customer-to-worker funds. Completing a task also rewards the worker with free bonus tokens.',
        },
        {
          q: 'What if a customer cancels?',
          a: 'Solvers do not spend tokens to apply, so nothing is lost if a task is cancelled before selection. (Any legacy applications that paid a fee before this change still receive a full automatic refund.) After a worker accepts, cancellation requires an admin dispute review.',
        },
      ],
    },
    terms: {
      title: 'Terms of Service',
      intro: 'Community expectations for anyone using NIRVOR.',
      items: [
        {
          q: 'Eligibility',
          a: 'Anyone with a verified email account may join NIRVOR. The 5 free welcome tokens are exclusively reserved for verified university email accounts (.edu, .edu.bd, .ac.bd).',
        },
        {
          q: 'Prohibited tasks & academic integrity',
          a: 'Scams, impersonation, abusive conduct, unlawful errands, and prohibited campus activities are strictly forbidden and lead to temporary suspension or permanent bans.',
        },
        {
          q: 'Dispute decisions',
          a: 'If completion proof is submitted accurately and approval is unfairly refused, either party may open a dispute. Platform administrators investigate evidence and issue the final decision.',
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      intro: 'How NIRVOR protects your personal details and financial privacy.',
      items: [
        {
          q: 'Private phone numbers, real names & emails',
          a: 'Your phone number, email, and student ID records are isolated from public profile views. You can also set a @username and hide your real name publicly from Profile settings, and choose when to share your phone number inside private task chat.',
        },
        {
          q: 'Private token balances',
          a: 'Your wallet balance and transaction ledger are never shown to other students or task customers.',
        },
        {
          q: 'Restricted verification documents',
          a: 'Optional student ID verification records are accessible only to you and authorized administrators conducting verification reviews.',
        },
      ],
    },
  }[type];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-2">
        {type === 'guidelines' && (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#087F5B] dark:text-[#34D399]">
            <ShieldCheck className="w-4 h-4" />
            <span>{isBn ? 'নিরাপদ ও বিশ্বাসযোগ্য মার্কেটপ্লেস' : 'Safe & trusted marketplace'}</span>
          </div>
        )}
        <h1 className="text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">{content.title}</h1>
        <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">{content.intro}</p>
      </div>
      <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
        {content.items.map((item) => (
          <div key={item.q} className="p-6 space-y-2">
            <h2 className="text-base font-semibold text-[#1F2937] dark:text-[#ECFDF5]">{item.q}</h2>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>
      {type === 'guidelines' && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-[#ECFDF5]/60 dark:bg-[#13261F] p-5 text-sm">
          <p className="text-[#064E3B] dark:text-[#D1FAE5]">
            {isBn
              ? 'নিয়ম ভঙ্গ হতে দেখলে সংশ্লিষ্ট টাস্ক পেজের রিপোর্ট বাটনে ক্লিক করুন।'
              : 'See something that breaks these guidelines? Use the Report button on any task page.'}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#087F5B] dark:text-[#34D399] shrink-0">
            <Link to="/terms" className="hover:underline">{isBn ? 'শর্তাবলী' : 'Terms'}</Link>
            <Link to="/privacy" className="hover:underline">{isBn ? 'গোপনীয়তা' : 'Privacy'}</Link>
            <Link to="/help" className="hover:underline">{isBn ? 'সহায়তা' : 'Help'}</Link>
          </div>
        </div>
      )}
    </div>
  );
}
