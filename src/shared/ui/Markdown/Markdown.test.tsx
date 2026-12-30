import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';

import { Markdown } from '.';

vi.mock('./lib/validate-image', () => ({ validateImage: () => Promise.resolve(true) }));

// Wait for useMarkdownExtender to finish, which renders the expected element
const renderMarkdown = async (markdown: string, selector: string) => {
  const { container } = render(<Markdown markdown={markdown} />);

  await waitFor(() => expect(container.querySelector(selector)).toBeInTheDocument());

  return container;
};

describe('Markdown', () => {
  test('removes scripts and event handlers from raw HTML', async () => {
    const container = await renderMarkdown(
      'before <img src="https://example.com/a.png" onerror="alert(1)"><script>alert(2)</script>',
      'img',
    );

    expect(container.querySelector('img')).toHaveAttribute('src', 'https://example.com/a.png');
    expect(container.querySelector('img')).not.toHaveAttribute('onerror');
    expect(container.querySelector('script')).not.toBeInTheDocument();
  });

  test('keeps YouTube embeds and removes other iframes', async () => {
    const container = await renderMarkdown(
      '![video](https://youtu.be/DFYRQ_zQ-gk)\n\n<iframe src="https://example.com"></iframe>',
      'iframe',
    );

    const iframes = container.querySelectorAll('iframe');

    expect(iframes).toHaveLength(1);
    expect(iframes[0]).toHaveAttribute('src', 'https://www.youtube.com/embed/DFYRQ_zQ-gk');
    expect(iframes[0].parentElement).toHaveClass('embed-container');
  });

  test('disables checkboxes and removes other inputs', async () => {
    const container = await renderMarkdown(
      '- [x] done\n\n<input type="checkbox"> <input type="text"> <input>',
      'li',
    );

    const inputs = container.querySelectorAll('input');

    expect(inputs).toHaveLength(2);
    inputs.forEach((input) => {
      expect(input).toHaveAttribute('type', 'checkbox');
      expect(input).toBeDisabled();
    });
    expect(inputs[0]).toBeChecked();
  });

  test('keeps text alignment', async () => {
    const container = await renderMarkdown('::: hljs-center\ncentered\n:::', 'p[style]');

    expect(container.querySelector('p')).toHaveStyle({ textAlign: 'center' });
  });

  test('keeps any class, style and target', async () => {
    const container = await renderMarkdown(
      '<a class="c" style="color: red" target="_blank" href="http://example.com/">x</a>',
      'a',
    );

    expect(container.querySelector('a')).toHaveClass('c');
    expect(container.querySelector('a')).toHaveStyle({ color: 'rgb(255, 0, 0)' });
    expect(container.querySelector('a')).toHaveAttribute('target', '_blank');
    expect(container.querySelector('a')).toHaveAttribute('href', 'http://example.com/');
  });

  test('removes links with disallowed protocols', async () => {
    const container = await renderMarkdown(
      '<a href="https://example.com" target="_blank">ok</a> ' +
        '<a href="javascript:alert(1)">bad</a> <a href="data:text/html,x">data</a> [md](javascript:alert(2))',
      'a',
    );

    expect(screen.getByText('ok')).toHaveAttribute('target', '_blank');
    expect(screen.getByText('bad')).toBeInTheDocument();
    expect(container.querySelectorAll('a[href^="javascript"]')).toHaveLength(0);
    expect(container.querySelectorAll('a[href^="data"]')).toHaveLength(0);
  });

  test.each([
    ['HTTP', 'http://example.com/a.png'],
    ['data URL', 'data:image/png;base64,AAAA'],
  ])('keeps %s images', async (_, src) => {
    const container = await renderMarkdown(`![image](${src})\n\n<img src="${src}">`, 'img');

    const images = container.querySelectorAll('img');

    expect(images).toHaveLength(2);
    images.forEach((image) => expect(image).toHaveAttribute('src', src));
  });
});
