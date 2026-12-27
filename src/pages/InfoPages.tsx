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

  const handleStartSolving = () => {
    setActiveRole('solver');
    if (firebaseUser) {
      navigate('/explore');
    } else {
      openSignInModal('/explore');
    }
  };

  if (page === 'become-a-provider') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-12">
        <div className="space-y-4 max-w-2xl">
          <p className="text-sm font-medium text-[#087F5B] dark:text-[#34D399]">
            For Solvers
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#064E3B] dark:text-[#ECFDF5] text-balance">
            Apply to tasks people need done.
          </h1>
          <p className="text-base text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
            Solvers on Nirvor do not post or offer service listings. Instead, browse open tasks posted by Seekers, apply to the ones you can finish, and get paid directly when the work is done.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button size="lg" onClick={handleStartSolving}>
              <span>Browse Open Tasks</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => {
                if (firebaseUser) navigate('/profile');
                else openSignInModal('/profile');
              }}
            >
              Update Profile
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Wrench,
              title: '01. Set up your profile',
              desc: 'List your skills, short bio, and work samples so Seekers know you can handle their task.',
            },
            {
              icon: Users,
              title: '02. Apply to posted tasks',
              desc: 'Find open tasks by category, location, or budget and send a short message explaining how you can help.',
            },
            {
              icon: Check,
              title: '03. Finish & get paid directly',
              desc: 'When a Seeker picks you, private chat opens automatically. Agree on payment directly and finish the job.',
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
              No posting or application fees
            </h3>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
              Nirvor is free to use. Remember: only Seekers post tasks — Solvers only apply to posted tasks.
            </p>
          </div>
          <Button onClick={handleStartSolving}>Browse Open Tasks</Button>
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
      title: 'Post a Task. Pick a Helper. Get It Done.',
      lead: 'Nirvor is a simple website where people post tasks they need done, and helpers apply to complete them.',
      sections: [
        {
          heading: 'How roles stay clear',
          body: 'Seekers post tasks with a budget and deadline. Solvers browse those open tasks and apply. Solvers cannot post or list services for sale — this keeps Nirvor simple and focused on real tasks that need finishing.',
        },
        {
          heading: 'Built for everyday & digital work',
          body: 'From tutoring, design, and tech help to errands, deliveries, and quick repairs, anyone can post a task or apply to help finish one.',
        },
        {
          heading: 'Free and direct',
          body: 'Nirvor charges no platform fees, tokens, or subscriptions. Once a Seeker picks a Solver, private chat opens so both people can coordinate and agree on payment directly.',
        },
      ],
    },
    faq: {
      eyebrow: 'Frequently Asked Questions',
      title: 'FAQs',
      lead: 'Quick answers about how Nirvor works.',
      sections: [
        {
          heading: 'Can a Solver post or offer a service?',
          body: 'No. Solvers can only browse open tasks and apply to complete them. Only Seekers can post a task request.',
        },
        {
          heading: 'Is Nirvor free to use?',
          body: 'Yes. Posting tasks, applying to tasks, messaging, voice notes, and tracking are free during our initial launch.',
        },
        {
          heading: 'How does payment work?',
          body: 'Nirvor does not hold or process money. Seekers and Solvers agree on payment directly before starting the task.',
        },
        {
          heading: 'When does private chat open?',
          body: 'Once a Seeker chooses a Solver for a posted task, a private chat opens automatically with text, safe image/file sharing, and voice messages.',
        },
        {
          heading: 'Can I hide my real name?',
          body: 'Yes. On your Profile page you can pick a permanent @username and hide your real name from public pages.',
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
          heading: 'Reporting an issue with a task or user',
          body: 'Use the Report or Dispute options directly inside any task page so our team can review the exact context quickly.',
        },
      ],
    },
    help: {
      eyebrow: 'Help Center',
      title: 'How to use Nirvor',
      lead: 'Everything you need to know about posting tasks as a Seeker or applying as a Solver.',
      sections: [
        {
          heading: 'Posting a task (Seeker)',
          body: 'Switch to Seeker mode, click "Post a Task", describe what you need done, add a budget and deadline, and publish for free.',
        },
        {
          heading: 'Applying to a task (Solver)',
          body: 'Switch to Solver mode, open "Browse Tasks", filter by category or location, and send a short message explaining how you can complete the task. Solvers cannot post or offer services.',
        },
        {
          heading: 'Chatting & finishing',
          body: 'Once a Solver is picked, private chat opens automatically. Use messages, files, voice notes, and live location tracking if the task involves delivery, then leave a rating when finished.',
        },
      ],
    },
    guidelines: {
      eyebrow: 'Community Standards',
      title: 'Community Guidelines',
      lead: 'Simple rules that keep Nirvor clear, respectful, and useful.',
      sections: [
        {
          heading: 'Post real tasks, apply honestly',
          body: 'Seekers should share clear instructions, honest budgets, and realistic deadlines. Solvers should only apply to tasks they can genuinely finish — do not post promotional or service-offer listings.',
        },
        {
          heading: 'Be respectful',
          body: 'Treat everyone with courtesy. Harassment, spam, misleading posts, and abusive behavior are not allowed and may lead to account suspension.',
        },
        {
          heading: 'Keep personal info safe',
          body: 'Never send sensitive personal documents, IDs, or banking cards in chat. Images are checked automatically before sending to help keep conversations safe.',
        },
      ],
    },
    terms: {
      eyebrow: 'Legal',
      title: 'Terms of Service',
      lead: 'By using Nirvor, you agree to these simple terms.',
      sections: [
        {
          heading: 'Platform purpose',
          body: 'Nirvor connects Seekers who post tasks with Solvers who apply to complete them. Agreements, deliverables, and payments are arranged directly between users.',
        },
        {
          heading: 'No platform fees during launch',
          body: 'Core features are free during the initial release. Any future optional features or fee changes will be announced clearly in advance.',
        },
        {
          heading: 'Account responsibility',
          body: 'You are responsible for activity under your account and for following our Community Guidelines and applicable laws.',
        },
      ],
    },
    privacy: {
      eyebrow: 'Privacy',
      title: 'Privacy Policy',
      lead: 'We collect only the information needed to run your account and connect Seekers and Solvers.',
      sections: [
        {
          heading: 'Account & profile data',
          body: 'Your display name (or @username if you hide your real name), focus area, bio, skills, portfolio links, and reviews are visible on your public profile.',
        },
        {
          heading: 'Private contact details',
          body: 'Your email address, full real name (when hidden), and optional phone number are stored privately and never shown publicly.',
        },
        {
          heading: 'Messages & safety checks',
          body: 'Private chats are accessible only to conversation participants. Images sent in chat are checked for safety before delivery, and moderation reports are restricted to admins.',
        },
      ],
    },
  };

  const doc = content[page];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-10">
      <div className="space-y-3 pb-6 border-b border-[#E2E8E5] dark:border-[#344A40]">
        <p className="text-sm font-medium text-[#087F5B] dark:text-[#34D399]">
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
          Browse Tasks →
        </Link>
      </div>
    </div>
  );
}
