import { convert } from 'html-to-text'
import { parseDocument } from 'htmlparser2'
import { StatusCodes } from 'http-status-codes'
import { find } from 'linkifyjs'
import { AppError } from '../errors/AppError'

const ALLOWED_TAGS = new Set(['p', 'div', 'br', 'h2', 'h3', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'del', 'ul', 'ol', 'li', 'blockquote', 'a'])
const DISCARDED_TAGS = new Set(['textarea', 'option', 'template', 'iframe', 'object', 'svg', 'math'])
type NoteHtmlNode = ReturnType<typeof parseDocument>['children'][number]

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function validNoteUrl(value: string) {
  if (!/^https?:\/\/[^\s]+$/i.test(value)) return false
  try {
    const url = new URL(value)
    return !url.username && !url.password
  } catch {
    return false
  }
}

function renderLink(href: string, contents: string) {
  return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${contents}</a>`
}

function linkifyText(value: string) {
  let html = ''
  let cursor = 0
  for (const link of find(value, 'url', { defaultProtocol: 'https' })) {
    if (!validNoteUrl(link.href)) continue
    html += escapeHtml(value.slice(cursor, link.start)) + renderLink(link.href, escapeHtml(link.value))
    cursor = link.end
  }
  return html + escapeHtml(value.slice(cursor))
}

function serializeNoteNode(node: NoteHtmlNode, depth: number, inLink = false): string {
  if (node.type === 'text') return inLink ? escapeHtml(node.data) : linkifyText(node.data)
  if (node.type !== 'tag' || DISCARDED_TAGS.has(node.name)) return ''
  if (depth > 100) throw new AppError('Note formatting is nested too deeply', StatusCodes.BAD_REQUEST)
  if (node.name === 'br') return '<br>'

  const href = node.name === 'a' && !inLink && validNoteUrl(node.attribs.href ?? '') ? node.attribs.href : null
  const contents = node.children.map((child) => serializeNoteNode(child, depth + 1, inLink || href !== null)).join('')
  if (!ALLOWED_TAGS.has(node.name)) return contents
  if (node.name === 'a') return href ? renderLink(href, contents) : contents
  const start = node.attribs.start ?? ''
  const attributes = node.name === 'ol' && /^-?\d{1,6}$/.test(start) ? ` start="${start}"` : ''
  return `<${node.name}${attributes}>${contents}</${node.name}>`
}

export function renderRichNoteContent(html: string) {
  return parseDocument(html).children.map((node) => serializeNoteNode(node, 0)).join('')
}

export function normalizeRichNoteContent(value: unknown) {
  if (typeof value !== 'string' || value.length > 60000) {
    throw new AppError('Formatted note content must be a string of at most 60000 characters', StatusCodes.BAD_REQUEST)
  }

  const html = renderRichNoteContent(value)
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
