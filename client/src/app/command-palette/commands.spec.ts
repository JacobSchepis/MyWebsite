import { PortfolioData, buildCommands, searchCommands } from './commands';

const data: PortfolioData = {
  gitHubUrl: 'https://github.example/me',
  linkedInUrl: 'https://linkedin.example/me',
  projects: [
    {
      slug: 'engine',
      title: 'Graphics Engine',
      stack: ['C++', 'OpenGL'],
      gitHubUrl: 'https://github.example/engine',
      liveUrl: null,
      liveLabel: 'Live demo',
    },
    {
      slug: 'shop',
      title: 'Shop',
      stack: ['Angular'],
      gitHubUrl: null,
      liveUrl: 'https://shop.example',
      liveLabel: 'Visit site',
    },
  ],
};

describe('command palette', () => {
  const commands = buildCommands(data);
  const labels = (query: string) => searchCommands(commands, query).map((c) => c.label);

  it('only offers live and code links that exist', () => {
    expect(commands.filter((c) => c.group === 'Live').map((c) => c.url)).toEqual([
      'https://shop.example',
    ]);
    expect(commands.filter((c) => c.group === 'Code').map((c) => c.url)).toEqual([
      'https://github.example/engine',
    ]);
  });

  it('shows everything for a blank query', () => {
    expect(searchCommands(commands, '  ')).toEqual(commands);
  });

  it('finds projects by their tech stack, ignoring case', () => {
    expect(labels('opengl')).toEqual(['Graphics Engine']);
    expect(labels('c++')).toEqual(['Graphics Engine']);
  });

  it('needs every word to match', () => {
    expect(labels('graphics code')).toEqual(['Graphics Engine: code']);
    expect(labels('graphics nonsense')).toEqual([]);
  });

  it('puts labels that start with the query first', () => {
    expect(labels('github')[0]).toBe('GitHub');
  });
});
