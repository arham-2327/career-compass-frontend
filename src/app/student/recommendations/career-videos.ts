// Curated YouTube videos per career (keyed by career id). Each id was checked against YouTube's oEmbed
// endpoint, so thumbnails and embeds resolve. To add or change a video, just edit this list.
export interface CareerVideo {
  id: string;       // YouTube video id (the part after ?v=)
  title: string;
  channel?: string;
  kind: 'Day in the life' | 'How to get started' | 'Overview';
}

export const CAREER_VIDEOS: Record<string, CareerVideo[]> = {
  'software-engineer': [
    { id: 'rAejJBmo55Y', title: 'Day in the Life of a Software Engineer at Google', channel: 'Divyanshi Srivastava', kind: 'Day in the life' },
    { id: 'MvzNaCLDbXI', title: 'Day in the Life of a Software Engineer | What Work Actually Looks Like', channel: 'Bytes of Belle', kind: 'Day in the life' },
    { id: 'hJQJ2ja0f7A', title: 'How to Become a Software Engineer | Requirements, Salary & Step-By-Step Guide', kind: 'How to get started' }
  ],
  'data-analyst': [
    { id: '82uIsqAVVzA', title: 'Day in the Life of a Data Analyst (Work From Home)', kind: 'Day in the life' },
    { id: 'PnJL5uVojII', title: 'What Does a Data Analyst Do? A Day in the Life of a Data Analyst', kind: 'Overview' },
    { id: '-4-GbWuAFms', title: 'How to become a Data Analyst with no experience | Roadmap, SQL, Python & AI', channel: 'Nishant Chahar', kind: 'How to get started' }
  ],
  'ux-designer': [
    { id: 'qqG1V0hYg7s', title: 'A Realistic Day in the Life as a UX Designer', channel: 'Hello Stephanie M', kind: 'Day in the life' },
    { id: 'z5mu5QTEIIY', title: 'Day in the Life of a UX Designer in NYC + Honest Q&A', channel: 'Small Moments', kind: 'Day in the life' },
    { id: 'gtIJzGsFf60', title: 'A Day in the Life of a Senior UX Designer | WFH in London', channel: 'UX Tshili', kind: 'Day in the life' }
  ],
  'product-manager': [
    { id: 'XtJevWGO2Vs', title: 'What Does a Product Manager Do? Product Management Explained for Beginners', channel: 'PM Expert', kind: 'Overview' },
    { id: '4w6bMX21Pg0', title: 'What Does a Product Manager Really Do? (Explained in 2 Minutes)', kind: 'Overview' },
    { id: '7UJpqtpjvL8', title: 'What It Takes to Become a Product Manager', channel: 'Coursera', kind: 'How to get started' }
  ],
  'cybersecurity-analyst': [
    { id: 'pfdQS1mkloc', title: 'How to become a Cybersecurity analyst – FREE Roadmap', channel: 'The Social Dork', kind: 'How to get started' },
    { id: 'ZnwFXZ7X34A', title: 'How to Become a Cybersecurity Analyst in 6 Months', channel: 'Luke Gough', kind: 'How to get started' },
    { id: '3xpidNDA6YM', title: 'Cyber Security Analyst: Job Style, Credentials, and Salary Insights', channel: 'Camille Thompson', kind: 'Overview' }
  ],
  'marketing-manager': [
    { id: 'wymUxwWJKyE', title: 'Day in the Life of a Marketing Manager | Inside a Marketing Career', channel: 'Workers Direct', kind: 'Day in the life' },
    { id: 'Y375B08OKww', title: 'A Day in the Life of a Marketing Manager: Career Insights & Tips', channel: 'educrossroads', kind: 'Day in the life' },
    { id: 'AVi3K5qBG_k', title: 'On My Way: A Day in the Life of a Marketing Manager', channel: 'NYC Singapore', kind: 'Day in the life' }
  ],
  'educator': [
    { id: 'hL56GfpZZIg', title: 'Inspired to Teach: A Day in the Life of Education Careers', channel: 'San Joaquin County Office of Education', kind: 'Day in the life' },
    { id: 'eQbXLsaYZy0', title: 'A Day in the Life of an Elementary School Teacher', channel: 'Indeed', kind: 'Day in the life' },
    { id: 'NHTCSxsWcFg', title: 'Why would anyone become a teacher in 2026?', channel: 'Gabe Dannenbring', kind: 'Overview' }
  ],
  'mechanical-engineer': [
    { id: '1amVwnbuObo', title: 'What do I do as a Mechanical Engineer?', channel: 'Engineering Gone Wild', kind: 'Overview' },
    { id: '3PYNQMH_O6k', title: 'How to Become a Mechanical Engineer | Skills, Degrees & Career Guide', channel: 'Whatuni', kind: 'How to get started' },
    { id: 'lQzFxV2vPy8', title: 'Career Paths for Mechanical Engineers', channel: 'Engineering Gone Wild', kind: 'Overview' }
  ]
};
