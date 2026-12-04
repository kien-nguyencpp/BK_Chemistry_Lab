/**
 * Hiển thị công thức toán / phương trình hóa học bằng KaTeX (+ mhchem cho \ce{...}).
 *   <Tex>{'v = k[A]^m'}</Tex>              – công thức trong dòng
 *   <Tex block>{'\\ce{HCl + NaOH -> NaCl + H2O}'}</Tex> – công thức riêng dòng
 *   <RichText text="Tốc độ $v \\sim 1/\\Delta t$ ..." /> – văn bản có công thức $...$
 */
import { useMemo } from 'react';
import katex from 'katex';
import 'katex/contrib/mhchem';
import 'katex/dist/katex.min.css';
import './Tex.css';

const cache = new Map();
function render(tex, block) {
  const key = `${block ? 'B' : 'I'}${tex}`;
  if (!cache.has(key)) {
    cache.set(
      key,
      katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: 'ignore', output: 'html' }),
    );
  }
  return cache.get(key);
}

export function Tex({ children, block = false, className = '' }) {
  const html = useMemo(() => render(String(children ?? ''), block), [children, block]);
  const Tag = block ? 'div' : 'span';
  return <Tag className={`tex ${block ? 'tex--block' : ''} ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Văn bản thường xen công thức đặt trong $...$; **đậm** cũng được hỗ trợ. */
export function RichText({ text, as: Tag = 'span', className }) {
  const parts = useMemo(() => {
    const withMath = (str, key) =>
      str.split(/(\$[^$]+\$)/g).map((seg, i) =>
        seg.length > 2 && seg.startsWith('$') && seg.endsWith('$') ? (
          <span key={`${key}-${i}`} className="tex" dangerouslySetInnerHTML={{ __html: render(seg.slice(1, -1), false) }} />
        ) : (
          seg && <span key={`${key}-${i}`}>{seg}</span>
        ),
      );
    return String(text ?? '')
      .split(/(\*\*.+?\*\*)/g)
      .map((s, j) => (s.startsWith('**') && s.endsWith('**') && s.length > 4 ? <strong key={j}>{withMath(s.slice(2, -2), j)}</strong> : withMath(s, j)));
  }, [text]);
  return <Tag className={className}>{parts}</Tag>;
}
