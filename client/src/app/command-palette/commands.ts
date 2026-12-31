/** What _Layout.cshtml writes into the page from Models/Portfolio.cs. */
export interface PortfolioData {
  gitHubUrl: string;
  linkedInUrl: string;
  projects: {
    slug: string;
    title: string;
    stack: string[];
    gitHubUrl: string | null;
    liveUrl: string | null;
    liveLabel: string;
  }[];
}

export interface Command {
  group: 'Page' | 'Project' | 'Live' | 'Code' | 'Link';
  label: string;
  url: string;
  /** Extra words that find this command, e.g. a project's tech stack. */
  keywords: string;
}

export function buildCommands(data: PortfolioData): Command[] {
  const page = (label: string, url: string): Command => ({
    group: 'Page',
    label,
    url,
    keywords: '',
  });
  const commands: Command[] = [
    page('Home', '/'),
    page('About', '/about'),
    page('Projects', '/projects'),
    page('Contact', '/contact'),
  ];

  for (const { slug, title, stack } of data.projects) {
    const url = `/projects#${slug}`;
    commands.push({ group: 'Project', label: title, url, keywords: stack.join(' ') });
  }
  for (const { title, liveUrl, liveLabel } of data.projects) {
    if (liveUrl) {
      commands.push({ group: 'Live', label: `${title}: ${liveLabel}`, url: liveUrl, keywords: '' });
    }
  }
  for (const { title, gitHubUrl } of data.projects) {
    if (gitHubUrl) {
      commands.push({ group: 'Code', label: `${title}: code`, url: gitHubUrl, keywords: 'github' });
    }
  }

  commands.push(
    { group: 'Link', label: 'GitHub', url: data.gitHubUrl, keywords: 'code' },
    { group: 'Link', label: 'LinkedIn', url: data.linkedInUrl, keywords: 'contact message' },
  );
  return commands;
}

/** Commands containing every word of the query, with label-prefix matches first. */
export function searchCommands(commands: Command[], query: string): Command[] {
  const text = query.trim().toLowerCase();
  if (!text) return commands;

  const words = text.split(/\s+/);
  const matches = commands.filter((command) => {
    const haystack = `${command.group} ${command.label} ${command.keywords}`.toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
  const rank = (command: Command) => (command.label.toLowerCase().startsWith(text) ? 0 : 1);
  return matches.sort((a, b) => rank(a) - rank(b));
}
