const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export const repository = 'gamedev-superpowers/gamedev-superpowers';
export const repositoryUrl = `https://github.com/${repository}`;

export const url = (path = '') => `${base}/${path}`;
export const handbookUrl = (route = '') => url(`handbook/#/${route}`);
export const lessonUrl = (slug: string) => handbookUrl(`c/${slug}`);
export const casePageUrl = (slug: string) => url(`case-studies/${slug}/`);
export const symptomPageUrl = (slug: string) => url(`symptoms/${slug}/`);
export const lessonPageUrl = (slug: string) => url(`lessons/${slug}/`);
export const buildPageUrl = (slug: string) => url(`build/${slug}/`);
export const newsletterEndpoint = 'https://uydmwnqsnoeozvkzqiyo.supabase.co/functions/v1/newsletter';
