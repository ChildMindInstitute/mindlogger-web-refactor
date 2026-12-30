import { defaultSchema, Options } from 'rehype-sanitize';

// Matches source src that isn't a data: URI
const SOURCE_SRC = /^(?!\s*data:)/i;

// Matches iframe src that VimeoBuilder and YoutubeBuilder generate
const IFRAME_SRC = /^https:\/\/(www\.youtube\.com\/embed|player\.vimeo\.com\/video)\/[\w-]+$/;

// Remove per-tag classes which would override className on *
const attributes = Object.fromEntries(
  Object.entries(defaultSchema.attributes ?? {}).map(([tagName, definitions]) => [
    tagName,
    definitions.filter(
      (definition) => !(Array.isArray(definition) && definition[0] === 'className'),
    ),
  ]),
);

export const sanitizeSchema: Options = {
  // Allow default tags and attributes including disabled checkboxes for task lists
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    // Allow formatting tags not already in defaultSchema
    'abbr',
    'acronym',
    'area',
    'article',
    'aside',
    'bdi',
    'bdo',
    'caption',
    'center',
    'cite',
    'col',
    'colgroup',
    'data',
    'dfn',
    'figcaption',
    'figure',
    'footer',
    'header',
    'hgroup',
    'map',
    'mark',
    'nav',
    'small',
    'time',
    'u',
    'wbr',
    // Allow audio and video for media links converted by MarkdownBuilder
    'audio',
    'video',
    // Allow iframe for Vimeo and YouTube links converted by MarkdownBuilder
    'iframe',
  ],
  attributes: {
    // Allow formatting attributes but not event handlers
    ...attributes,
    // Allow class and style attributes on all tags
    '*': [...(attributes['*'] ?? []), 'className', 'style'],
    // Allow target attribute on links
    a: [...(attributes.a ?? []), 'target'],
    area: ['href', 'target'],
    // Allow attributes for media links converted by MarkdownBuilder
    audio: ['controls'],
    video: ['controls'],
    source: [...(attributes.source ?? []), ['src', SOURCE_SRC], 'type'],
    // Allow attributes for Vimeo and YouTube links converted by MarkdownBuilder
    iframe: [['src', IFRAME_SRC], 'title', 'name', 'frameBorder', 'allow', 'allowFullScreen'],
  },
  // Allow disabled checkboxes for task lists
  required: { input: { disabled: true } },
  strip: [...(defaultSchema.strip ?? []), 'style'],
  protocols: {
    // Allow data: URIs for image sources only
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

const removeDisallowedElements = (node: HastNode) => {
  if (!node.children) return;

  node.children = node.children.filter((child) => {
    if (child.type !== 'element') return true;
    // Remove iframe not converted from Vimeo or YouTube link
    if (child.tagName === 'iframe' && !child.properties?.src) return false;
    // Remove input that isn't a task list checkbox
    if (child.tagName === 'input' && child.properties?.type !== 'checkbox') return false;
    return true;
  });
  node.children.forEach(removeDisallowedElements);
};

export const rehypeRemoveDisallowedElements = () => removeDisallowedElements;
