import { useEffect, useRef, useState } from 'react';

import { copy, globe, linkIcon, panelLeft, sparkles, tick } from '../assets';
import { useLazyGetSummaryQuery } from '../services/article';
import { formatSummary, formatSummaryForCopy } from '../utils/summary';
import { documentPayload, validateDocument } from '../utils/document';
import Hero from './Hero';

const documentSummaryVersion = 4;

const getHost = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

const Demo = () => {
  const [article, setArticle] = useState({ url: '', summary: '', title: '' });
  // For document uploads, restore this state and the source selector below.
  // const [sourceType, setSourceType] = useState('link');
  const sourceType = 'link';
  const [draftUrl, setDraftUrl] = useState('');
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [requestError, setRequestError] = useState('');
  const [isPreparing, setIsPreparing] = useState(false);
  const [allArticles, setAllArticles] = useState([]);
  const [copied, setCopied] = useState('');
  const [historyOpen, setHistoryOpen] = useState(
    () => window.matchMedia('(min-width: 769px)').matches
  );
  const summaryRef = useRef(null);
  const fileInputRef = useRef(null);
  const [getSummary, { isFetching }] = useLazyGetSummaryQuery();
  const busy = isFetching || isPreparing;

  useEffect(() => {
    try {
      const storedArticles = JSON.parse(localStorage.getItem('articles') || '[]');
      if (Array.isArray(storedArticles)) setAllArticles(storedArticles);
    } catch {
      localStorage.removeItem('articles');
    }
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const documentError = sourceType === 'document' ? validateDocument(file) : '';
    if (documentError) {
      setFileError(documentError);
      return;
    }
    setFileError('');
    setRequestError('');
    const id = sourceType === 'document'
      ? `document:${file.name}:${file.size}:${file.lastModified}`
      : draftUrl.trim();
    const existingArticle = allArticles.find((item) => (item.id || item.url) === id);
    if (existingArticle && (sourceType !== 'document' || existingArticle.summaryVersion === documentSummaryVersion)) {
      setArticle(existingArticle);
      scrollToSummary();
      return;
    }

    let payload;
    try {
      setIsPreparing(true);
      payload = sourceType === 'document'
        ? { document: await documentPayload(file) }
        : { articleUrl: draftUrl.trim() };
    } catch {
      setFileError('Could not read this file. Please select it again.');
      return;
    } finally {
      setIsPreparing(false);
    }
    const { data, error } = await getSummary(payload);
    if (error) {
      setRequestError(error.data?.error || error.data?.message || 'Please try again in a moment.');
      return;
    }
    const summary = data?.summary;
    const hasSummary = Array.isArray(summary) ? summary.length > 0 : Boolean(summary);

    if (hasSummary) {
      const newArticle = {
        id,
        sourceType,
        ...(sourceType === 'document' ? { summaryVersion: documentSummaryVersion } : {}),
        url: sourceType === 'link' ? draftUrl.trim() : '',
        title: data.title || (sourceType === 'document' ? file.name : getHost(draftUrl)),
        summary,
      };
      const updatedArticles = [newArticle, ...allArticles.filter((item) => (item.id || item.url) !== id)];

      setArticle(newArticle);
      setAllArticles(updatedArticles);
      try {
        localStorage.setItem('articles', JSON.stringify(updatedArticles));
      } catch {
        // Keep the current summary available even if browser storage is full.
      }
      window.requestAnimationFrame(() => {
        summaryRef.current?.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'auto'
            : 'smooth',
          block: 'start',
        });
      });
    }
  };

  const removeFile = () => {
    setFile(null);
    setFileError('');
    setRequestError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCopy = async (value, id) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      window.setTimeout(() => setCopied(''), 2500);
    } catch {
      setCopied('');
    }
  };

  const formattedSummary = formatSummary(article.summary);
  const summaryTitle = article.title || 'Key takeaways';
  const summaryText = formatSummaryForCopy(summaryTitle, formattedSummary);
  const copyParagraphSelection = (event) => {
    const selection = window.getSelection();
    if (!selection || !event.currentTarget.contains(selection.anchorNode) ||
        !event.currentTarget.contains(selection.focusNode)) return;
    const selectedText = selection.toString().trim();
    if (!selectedText) return;
    event.clipboardData.setData('text/plain', formatSummaryForCopy(summaryTitle, {
      type: 'paragraph',
      items: [selectedText],
    }));
    event.preventDefault();
  };
  const scrollToSummary = () => {
    window.requestAnimationFrame(() => {
      summaryRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
        block: 'start',
      });
    });
  };

  return (
    <div className="demo_layout">
      <aside className={`history_sidebar ${historyOpen ? 'is-expanded' : ''}`}>
        <div className="sidebar_header">
          <button
            type="button"
            className="sidebar_toggle"
            aria-label={historyOpen ? 'Hide recent articles' : 'Show recent articles'}
            aria-expanded={historyOpen}
            onClick={() => setHistoryOpen((open) => !open)}
          >
            <img src={panelLeft} alt="" aria-hidden="true" />
          </button>
            {historyOpen && <strong>Recent summaries</strong>}
        </div>

        {historyOpen && (
          <div className="sidebar_content">
            <div className="sidebar_heading">
              <span>History</span>
              <span className="sidebar_count">{allArticles.length}</span>
            </div>
            {allArticles.length > 0 ? (
              <div className="sidebar_history_list">
                {allArticles.slice().reverse().map((item) => (
                  <div className="sidebar_history_item" key={item.id || item.url}>
                    <button
                      type="button"
                      className="sidebar_article_select"
                      onClick={() => {
                        setArticle(item);
                        setRequestError('');
                        if (item.sourceType !== 'document') setDraftUrl(item.url);
                        if (window.matchMedia('(max-width: 768px)').matches) {
                          setHistoryOpen(false);
                        }
                        scrollToSummary();
                      }}
                      title={item.url || item.title}
                    >
                      <span className="history_favicon" aria-hidden="true">
                        {(item.sourceType === 'document' ? 'D' : getHost(item.url).charAt(0)).toUpperCase()}
                      </span>
                      <span className="history_text">
                        <span className="history_title">
                          {item.title || getHost(item.url)}
                        </span>
                        <span className="history_url">
                          {item.sourceType === 'document' ? 'Document' : getHost(item.url)}
                        </span>
                      </span>
                    </button>
                    {item.sourceType !== 'document' && <button
                      type="button"
                      className="copy_btn sidebar_copy_btn"
                      aria-label={`Copy link to ${item.title || getHost(item.url)}`}
                      onClick={() => handleCopy(item.url, item.url)}
                    >
                      <img
                        src={copied === item.url ? tick : copy}
                        alt=""
                        aria-hidden="true"
                      />
                    </button>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="history_empty">
                Your recent summaries will appear here.
              </p>
            )}
          </div>
        )}
      </aside>

      <div className="workspace">
        <div className="workspace_content">
          <Hero />
          <section className="demo_section">
      <div className="search_panel">
        {/* Source selector disabled while only article links are supported.
        <div className="source_options" aria-label="Summary source">
          {[
            'link',
            // 'document', // Temporarily disabled. Uncomment to restore uploads.
          ].map((type) => (
            <button
              type="button"
              key={type}
              aria-pressed={sourceType === type}
              disabled={busy}
              onClick={() => {
                setSourceType(type);
                setFileError('');
                setRequestError('');
              }}
            >
              {type === 'link' ? 'Article link' : 'Upload document'}
            </button>
          ))}
        </div>
        */}
        <form className={sourceType === 'link' ? 'search_form' : 'document_form'} onSubmit={handleSubmit}>
          {sourceType === 'link' ? <>
          <img src={linkIcon} alt="" aria-hidden="true" className="search_icon" />
          <label className="sr-only" htmlFor="article-url">
            Article URL
          </label>
          <input
            id="article-url"
            type="url"
            placeholder="Paste an article link"
            value={draftUrl}
            onChange={(event) => setDraftUrl(event.target.value)}
            required
            disabled={busy}
            autoComplete="url"
            className="url_input"
          />
          </> : null}
          <div className="document_picker" hidden={sourceType !== 'document'}>
            <label className="document_input">
              <span>Select a PDF or Word document</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                disabled={busy}
                onChange={(event) => {
                  const selected = event.target.files?.[0] || null;
                  setFile(selected);
                  setFileError(selected ? validateDocument(selected) : '');
                  setRequestError('');
                }}
              />
            </label>
            {file && (
              <button
                type="button"
                className="remove_document"
                aria-label={`Remove ${file.name}`}
                title="Remove selected document"
                disabled={busy}
                onClick={removeFile}
              >
                ×
              </button>
            )}
          </div>
          <button type="submit" className="submit_btn" disabled={busy || (sourceType === 'document' && !file)}>
            {!busy && <img src={sparkles} alt="" aria-hidden="true" />}
            {busy ? 'Summarizing…' : 'Summarize'}
          </button>
        </form>
        <p className="search_hint">
          {sourceType === 'link'
            ? 'Works with articles, essays, and blog posts.'
            : 'PDF, DOC, or DOCX up to 3 MB. Long documents may take several minutes.'}
        </p>
        {fileError && <p className="file_error" role="alert">{fileError}</p>}

      </div>

      <div className="result_area" aria-live="polite">
        {isFetching && (
          <div className="status_card" role="status">
            <span className="loading_spinner" aria-hidden="true" />
            <span>
              <strong>{sourceType === 'document' ? 'Generating your summary' : 'Reading your article'}</strong>
              <small>Pulling out the main ideas…</small>
            </span>
          </div>
        )}

        {!isFetching && requestError && (
          <div className="error_card" role="alert">
            <span className="error_mark" aria-hidden="true">!</span>
            <span>
              <strong>We couldn’t summarize that source</strong>
              <small>{requestError}</small>
            </span>
          </div>
        )}

        {!isFetching && !requestError && formattedSummary.items.length > 0 && (
          <article className="result_card" ref={summaryRef}>
            <div className="result_header">
              <div className="result_title_block">
                <p className="result_kicker">{article.sourceType === 'document' ? 'Document summary' : 'Article summary'}</p>
                <h2>{summaryTitle}</h2>
                {article.sourceType !== 'document' && (
                <a href={article.url} target="_blank" rel="noreferrer" className="source_link">
                  <img src={globe} alt="" aria-hidden="true" />
                  {getHost(article.url)}
                </a>
                )}
              </div>
              <button
                type="button"
                className="copy_summary_btn"
                onClick={() => handleCopy(summaryText, 'summary')}
              >
                <img
                  src={copied === 'summary' ? tick : copy}
                  alt=""
                  aria-hidden="true"
                />
                {copied === 'summary' ? 'Copied' : 'Copy summary'}
              </button>
            </div>
            {formattedSummary.type === 'list' ? (
              <ul className="summary_points">
                {formattedSummary.items.map((point, index) => (
                  <li key={`${index}-${point}`}>
                    <span className="summary_bullet" aria-hidden="true" />
                    <p>{point}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="summary_paragraphs" onCopy={copyParagraphSelection}>
                {formattedSummary.items.map((paragraph, index) => (
                  <p key={`${index}-${paragraph}`}>{paragraph}</p>
                ))}
              </div>
            )}
          </article>
        )}
      </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Demo;
