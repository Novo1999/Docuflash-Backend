import { convert } from 'html-to-text'
import { StatusCodes } from 'http-status-codes'
import sanitizeHtml from 'sanitize-html'
import { AppError } from '../errors/AppError'

function validNoteUrl(value: string) {
  if (!/^https?:\/\/[^\s]+$/i.test(value)) return false
  try {
    const url = new URL(value)
    return !url.username && !url.password
  } catch {
    return false
  }
}

export function normalizeRichNoteContent(value: unknown) {
  if (typeof value !== 'string' || value.length > 60000) {
    throw new AppError('Formatted note content must be a string of at most 60000 characters', StatusCodes.BAD_REQUEST)
  }

  const html = sanitizeHtml(value, {
    allowedTags: ['p', 'div', 'br', 'h2', 'h3', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'del', 'ul', 'ol', 'li', 'blockquote', 'a'],
    allowedAttributes: { a: ['href', 'target', 'rel'], ol: ['start'] },
    allowedSchemes: ['http', 'https'],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attributes): sanitizeHtml.Tag => ({
        tagName,
        attribs: validNoteUrl(attributes.href ?? '')
          ? { href: attributes.href, target: '_blank', rel: 'noopener noreferrer' }
          : {},
      }),
    },
  })
  const content = convert(html, {
    wordwrap: false,
    selectors: [
      { selector: 'a', options: { ignoreHref: true } },
      { selector: 'h2', options: { uppercase: false } },
      { selector: 'h3', options: { uppercase: false } },
    ],
  }).trim()
  return { content, richContent: content ? html : null }
}
