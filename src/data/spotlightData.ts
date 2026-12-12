import type { SpotlightPost } from '../types/spotlight';

export const DEFAULT_SPOTLIGHT_POSTS: SpotlightPost[] = [
  {
    id: 'spotlight-chakaria-tutor-media',
    slug: 'chakaria-tutor-media-digital-platform',
    title: 'চকরিয়া টিউটর মিডিয়াকে পূর্ণাঙ্গ ডিজিটাল প্ল্যাটফর্মে রূপ দেওয়ার উদ্যোগ',
    category: 'Partnership',
    summary:
      'Chakaria Tutor Media is partnering with Tectonic to build a complete, modern online platform for its tutoring network.',
    body: [
      'We are happy to announce our partnership with Chakaria Tutor Media to build a complete digital platform for their tutoring and student support network.',
      'Through this project, Tectonic is creating an easy-to-use online system for tutor registration, guardian requests, smart matching, and clear communication—making daily coordination faster and more reliable.',
      'This partnership was also featured in a news report by Nirontor Shonbad. You can read the full news article using the link below.',
    ].join('\n\n'),
    publishedDate: '2026-12-12',
    featured: true,
    embeds: [
      {
        id: 'embed-nirontor-4379',
        kind: 'news',
        title: 'চকরিয়া টিউটর মিডিয়াকে পূর্ণাঙ্গ ডিজিটাল প্ল্যাটফর্মে রূপ দেওয়ার উদ্যোগ',
        sourceName: 'নিরন্তর সংবাদ (nirontorshonbad.com)',
        url: 'https://nirontorshonbad.com/news/4379',
        excerpt:
          'চকরিয়া টিউটর মিডিয়াকে পূর্ণাঙ্গ ডিজিটাল প্ল্যাটফর্মে রূপ দেওয়ার উদ্যোগ নিয়ে সংবাদ প্রতিবেদন।',
        embedHtml: false,
      },
    ],
  },
];
