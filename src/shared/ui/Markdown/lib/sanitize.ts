import { defaultSchema, Options } from 'rehype-sanitize';

// Matches the iframe src that YoutubeBuilder and VimeoBuilder generate
const EMBED_SRC = /^https:\/\/(www\.youtube\.com\/embed|player\.vimeo\.com\/video)\/[\w-]+$/;

// Matches the style that MarkdownBuilder.extendTextAlign generates
const TEXT_ALIGN_STYLE = /^text-align: (left|center|right);$/;

// GitHub's schema plus what our Markdown extensions generate
export const sanitizeSchema: Options = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'audio', 'iframe', 'mark', 'u', 'video'],
  attributes: {
    ...defaultSchema.attributes,
    a: [...(defaultSchema.attributes?.a ?? []), ['target', '_blank']],
    audio: ['controls'],
    div: [
      ...(defaultSchema.attributes?.div ?? []),
      ['className', 'embed-container', /^hljs-(left|center|right)$/],
    ],
    iframe: [['src', EMBED_SRC], 'title', 'name', 'frameBorder', 'allow', 'allowFullScreen'],
    p: [...(defaultSchema.attributes?.p ?? []), ['style', TEXT_ALIGN_STYLE]],
    source: [...(defaultSchema.attributes?.source ?? []), 'src', 'type'],
    video: ['controls'],
  },
  strip: [...(defaultSchema.strip ?? []), 'style'],
  protocols: {
    ...defaultSchema.protocols,
    href: ['http', 'https', 'mailto', 'tel'],
    src: ['data', 'http', 'https'],
  },
};

type HastNode = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

const removeIframesWithoutSrc = (node: HastNode) => {
  if (!node.children) return;

  node.children = node.children.filter(
    (child) => !(child.type === 'element' && child.tagName === 'iframe' && !child.properties?.src),
  );
  node.children.forEach(removeIframesWithoutSrc);
};

// Sanitizing drops an iframe's src when it isn't a YouTube or Vimeo embed, so
// remove the empty iframe as well. Only removes nodes, so it is safe to run
// after sanitizing.
export const rehypeRemoveIframesWithoutSrc = () => removeIframesWithoutSrc;
