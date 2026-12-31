import { Box, SxProps } from '@mui/material';
import ReactMarkdown from 'react-markdown';
import { ReactMarkdownOptions } from 'react-markdown/lib/react-markdown';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';

import { rehypeRemoveDisallowedElements, sanitizeSchema } from './lib/sanitize';
import { useMarkdownExtender } from './lib/useMarkdownExtender';

import './style.css';
import { useCustomTranslation } from '~/shared/utils';

export type MarkdownProps = Omit<
  ReactMarkdownOptions,
  'children' | 'remarkPlugins' | 'rehypePlugins' | 'transformLinkUri'
> & {
  markdown: string;
  sx?: SxProps;
};

export const Markdown = ({ markdown: markdownProp, sx, ...rest }: MarkdownProps) => {
  const { t } = useCustomTranslation();
  const { isLoading, markdown } = useMarkdownExtender(markdownProp);

  if (isLoading) {
    return <Box>{t('loading')}</Box>;
  }

  return (
    <Box id="markdown-wrapper" data-testid="markdown" sx={sx}>
      <ReactMarkdown
        {...rest}
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[
          rehypeRaw,
          [rehypeSanitize, sanitizeSchema],
          rehypeRemoveDisallowedElements,
        ]}
        transformLinkUri={false}
      >
        {markdown}
      </ReactMarkdown>
    </Box>
  );
};
