import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, HelpCircle, Mail, Shield, Users, Wrench } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { usePreferences } from '../lib/preferences';
import { Button } from '../components/ui';

type InfoPageKind =
  | 'about'
  | 'become-a-provider'
  | 'faq'
  | 'contact'
  | 'help'
  | 'guidelines'
  | 'terms'
  | 'privacy';

export function InfoPages({ page }: { page: InfoPageKind }) {
  const { firebaseUser, openSignInModal } = useAuth();
  const { setActiveRole } = usePreferences();
  const navigate = useNavigate();

  const handleStartProviding = () => {
    setActiveRole('solver');
    if (firebaseUser) {
      navigate('/profile');
    } else {
      openSignInModal('/profile');
    }
  };

  if (page === 'become-a-provider') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-12">
        <div className="space-y-4 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#087F5B] dark:text-[#34D399]">
            Become a Service Provider
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#064E3B] dark:text-[#ECFDF5] text-balance">
            Your Skills Deserve Opportunities.
          </h1>
          <p className="text-base text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
            Whether you are a student, freelancer, professional, or skilled worker, Nirvor lets you set up one free profile, showcase your skills and portfolio, and apply to open service requests.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button size="lg" onClick={handleStartProviding}>
              <span>{firebaseUser ? 'Complete Provider Profile' : 'Join as a Provider'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button variant="secondary" size="lg" onClick={() => navigate('/explore')}>
              Browse Open Requests
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Wrench,
              title: 'Build your profile',
              desc: 'List your skills, write a clear bio about what you offer, and link up to 10 portfolio samples.',
            },
            {
              icon: Users,
              title: 'Apply to requests',
              desc: 'Search opportunities by category, location, or keyword and send a thoughtful proposal.',
            },
            {
              icon: Check,
              title: 'Connect directly',
              desc: 'Once selected, coordinate details in private chat and agree on service terms directly.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-6 space-y-3"
              >
                <span className="inline-flex w-10 h-10 rounded-lg bg-[#D1FAE5] dark:bg-[#064E3B] text-[#087F5B] dark:text-[#34D399] items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <h2 className="text-base font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                  {item.title}
                </h2>
                <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-[#D1FAE5]/45 dark:bg-[#064E3B]/50 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
              Free during initial launch
            </h3>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
              There are no posting fees, application fees, or subscriptions to get started on Nirvor.
            </p>
          </div>
          <Button onClick={() => navigate('/explore')}>Explore Services</Button>
        </div>
      </div>
    );
  }

  const content: Record<
    Exclude<InfoPageKind, 'become-a-provider'>,
    { eyebrow: string; title: string; lead: string; sections: Array<{ heading: string; body: string }> }
  > = {
    about: {
      eyebrow: 'About Nirvor',
      title: 'Find Help. Offer Skills. Get Things Done.',
      lead: 'Nirvor is an all-purpose service marketplace connecting people who need help with people who have skills, time, or services to offer.',
      sections: [
        {
          heading: 'Built for everyone',
          body: 'Students, freelancers, professionals, skilled workers, individuals, families, and businesses can all use Nirvor to discover services, request help, and find flexible opportunities in one place.',
        },
        {
          heading: 'One account, two ways to participate',
          body: 'You never need separate accounts to seek and offer services. From a single free account you can post service requests, browse opportunities, manage applications, and build your reputation.',
        },
        {
          heading: 'Free initial launch',
          body: 'Nirvor is launching without platform fees, tokens, credits, or subscriptions. Users independently discuss and agree on service compensation directly with each other.',
        },
      ],
    },
    faq: {
      eyebrow: 'Frequently Asked Questions',
      title: 'FAQs',
      lead: 'Quick answers about using Nirvor to request or offer services.',
      sections: [
        {
          heading: 'Is Nirvor free to use?',
          body: 'Yes. Registering, browsing services, posting requests, applying for tasks, creating a provider profile, and messaging other users are completely free in our initial release.',
        },
        {
          heading: 'Can I both request and offer services with one account?',
          body: 'Yes. Every account can switch freely between seeking services and offering services whenever you need.',
        },
        {
          heading: 'How is service compensation handled?',
          body: 'Nirvor does not process platform payments during this launch. Service seekers and providers agree directly on scope, timeline, and compensation before work begins.',
        },
        {
          heading: 'How do messages stay focused and private?',
          body: 'Public comments are available on open requests for quick questions. Private messaging opens automatically inside a dedicated thread once a seeker selects a provider for a request.',
        },
        {
          heading: 'Can I keep my real name private?',
          body: 'Yes. From your Profile page, you can choose an optional @username and enable "Hide my real name publicly" so other users see your handle instead of your full name.',
        },
      ],
    },
    contact: {
      eyebrow: 'Contact',
      title: 'Get in Touch',
      lead: 'Have a question, feedback, or an issue to report? Reach out to the Nirvor team.',
      sections: [
        {
          heading: 'General inquiries & feedback',
          body: 'Send us a note anytime at support@nirvor.app with details about your question or suggestion.',
        },
        {
          heading: 'Reporting an issue with a request or user',
          body: 'Use the Report or Dispute options directly inside any service request page so our moderation team can review the exact context quickly.',
        },
      ],
    },
    help: {
      eyebrow: 'Help Center',
      title: 'How to use Nirvor',
      lead: 'Everything you need to know about posting requests, applying as a provider, and communicating clearly.',
      sections: [
        {
          heading: 'Posting a service request',
          body: 'Click "Post a Request", choose a category, describe what you need clearly, set an expected budget and deadline, and publish for free.',
        },
        {
          heading: 'Applying for available requests',
          body: 'Browse Explore Services, filter by category or location, open a request, and submit a short note explaining how you can help.',
        },
        {
          heading: 'Tracking progress & reviewing',
          body: 'Once a provider is selected, coordinate via Messages, use live location tracking for physical errands if helpful, and leave an honest rating after completion.',
        },
      ],
    },
    guidelines: {
      eyebrow: 'Community Standards',
      title: 'Community Guidelines',
      lead: 'Clear expectations keep Nirvor respectful and useful for everyone.',
      sections: [
        {
          heading: 'Be honest and specific',
          body: 'Write clear descriptions, realistic budgets, and accurate timelines. Only apply for services you genuinely have the skills and time to complete.',
        },
        {
          heading: 'Communicate respectfully',
          body: 'Treat seekers and providers with courtesy. Harassment, spam, misleading listings, and abusive behavior are not allowed and may result in account suspension.',
        },
        {
          heading: 'Protect your personal details',
          body: 'Only share sensitive contact information or exact addresses when you are comfortable and ready to work with the other person. Use our username privacy option anytime.',
        },
      ],
    },
    terms: {
      eyebrow: 'Legal',
      title: 'Terms of Service',
      lead: 'By accessing or using Nirvor, you agree to these baseline terms.',
      sections: [
        {
          heading: 'Marketplace role',
          body: 'Nirvor is a platform that connects people who need services with people who offer them. Service agreements, deliverables, and compensation terms are arranged directly between users.',
        },
        {
          heading: 'Free initial release',
          body: 'Core marketplace features are provided without platform fees during the initial launch. Future optional features or monetization changes will be announced clearly in advance.',
        },
        {
          heading: 'Account responsibility',
          body: 'You are responsible for activity under your account and for complying with our Community Guidelines and applicable laws. Admins may suspend accounts that violate platform standards.',
        },
      ],
    },
    privacy: {
      eyebrow: 'Privacy',
      title: 'Privacy Policy',
      lead: 'We collect only the information needed to operate your account and connect you with other users.',
      sections: [
        {
          heading: 'Account & profile data',
          body: 'Your display name (or @username if you hide your real name), chosen focus area, bio, skills, portfolio links, and reviews are visible on your public profile.',
        },
        {
          heading: 'Private contact details',
          body: 'Your email address, full real name (when hidden), and optional phone number are stored in restricted private records and are not shown publicly on the marketplace.',
        },
        {
          heading: 'Messages & moderation records',
          body: 'Private task messages are accessible only to conversation participants. Reports, disputes, and moderation records are restricted strictly to authorized platform administrators.',
        },
      ],
    },
  };

  const doc = content[page];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-10">
      <div className="space-y-3 pb-6 border-b border-[#E2E8E5] dark:border-[#344A40]">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#087F5B] dark:text-[#34D399]">
          {doc.eyebrow}
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#064E3B] dark:text-[#ECFDF5]">
          {doc.title}
        </h1>
        <p className="text-base text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
          {doc.lead}
        </p>
      </div>

      <div className="space-y-8">
        {doc.sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2 className="text-lg font-bold text-[#064E3B] dark:text-[#ECFDF5]">
              {section.heading}
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
              {section.body}
            </p>
          </section>
        ))}
      </div>

      {page === 'contact' && (
        <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-[#D1FAE5] dark:bg-[#064E3B] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">support@nirvor.app</p>
              <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">Email us with questions or feedback.</p>
            </div>
          </div>
          <a href="mailto:support@nirvor.app">
            <Button variant="secondary" size="sm">Open Email</Button>
          </a>
        </div>
      )}

      <div className="pt-6 border-t border-[#E2E8E5] dark:border-[#344A40] flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B] dark:text-[#A7B9B0]">
        <div className="flex flex-wrap gap-4">
          <Link to="/about" className="hover:text-[#087F5B] dark:hover:text-[#34D399] inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> About
          </Link>
          <Link to="/faq" className="hover:text-[#087F5B] dark:hover:text-[#34D399] inline-flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5" /> FAQs
          </Link>
          <Link to="/guidelines" className="hover:text-[#087F5B] dark:hover:text-[#34D399] inline-flex items-center gap-1">
            <Shield className="w-3.5 h-3.5" /> Guidelines
          </Link>
        </div>
        <Link to="/explore" className="font-semibold text-[#087F5B] dark:text-[#34D399] hover:underline">
          Explore Services →
        </Link>
      </div>
    </div>
  );
}
