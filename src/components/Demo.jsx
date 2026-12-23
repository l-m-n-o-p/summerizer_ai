import { useEffect, useRef, useState } from 'react';

import { copy, globe, linkIcon, panelLeft, sparkles, tick } from '../assets';
import { useLazyGetSummaryQuery } from '../services/article';
import Hero from './Hero';

const getHost = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

const Demo = () => {
  const [article, setArticle] = useState({ url: '', summary: '', title: '' });
  const [allArticles, setAllArticles] = useState([]);
  const [copied, setCopied] = useState('');
  const [historyOpen, setHistoryOpen] = useState(
    () => window.matchMedia('(min-width: 769px)').matches
  );
  const summaryRef = useRef(null);
  const [getSummary, { error, isFetching }] = useLazyGetSummaryQuery();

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

    const existingArticle = allArticles.find((item) => item.url === article.url);
    if (existingArticle) {
      setArticle(existingArticle);
      return;
    }

    const { data } = await getSummary({ articleUrl: article.url });
    const summary = data?.summary;
    const hasSummary = Array.isArray(summary) ? summary.length > 0 : Boolean(summary);

    if (hasSummary) {
      const newArticle = {
        ...article,
        title: data.title || getHost(article.url),
        summary,
      };
      const updatedArticles = [newArticle, ...allArticles];

      setArticle(newArticle);
      setAllArticles(updatedArticles);
      localStorage.setItem('articles', JSON.stringify(updatedArticles));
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

  const handleCopy = async (value, id) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      window.setTimeout(() => setCopied(''), 2500);
    } catch {
      setCopied('');
    }
  };

  const summaryPoints = Array.isArray(article.summary)
    ? article.summary.filter((point) => typeof point === 'string' && point.trim())
    : article.summary
      ? [article.summary]
      : [];
  const summaryText = summaryPoints.join('\n\n');
  const errorMessage =
    error?.data?.error || error?.data?.message || 'Please try again in a moment.';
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
          {historyOpen && <strong>Recent articles</strong>}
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
                  <div className="sidebar_history_item" key={item.url}>
                    <button
                      type="button"
                      className="sidebar_article_select"
                      onClick={() => {
                        setArticle(item);
                        if (window.matchMedia('(max-width: 768px)').matches) {
                          setHistoryOpen(false);
                        }
                        scrollToSummary();
                      }}
                      title={item.url}
                    >
                      <span className="history_favicon" aria-hidden="true">
                        {getHost(item.url).charAt(0).toUpperCase()}
                      </span>
                      <span className="history_text">
                        <span className="history_title">
                          {item.title || getHost(item.url)}
                        </span>
                        <span className="history_url">{getHost(item.url)}</span>
                      </span>
                    </button>
                    <button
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
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="history_empty">
                Summarized articles will appear here.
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
        <form className="search_form" onSubmit={handleSubmit}>
          <img src={linkIcon} alt="" aria-hidden="true" className="search_icon" />
          <label className="sr-only" htmlFor="article-url">
            Article URL
          </label>
          <input
            id="article-url"
            type="url"
            placeholder="Paste an article link"
            value={article.url}
            onChange={(event) => setArticle({ ...article, url: event.target.value })}
            required
            disabled={isFetching}
            autoComplete="url"
            className="url_input"
          />
          <button type="submit" className="submit_btn" disabled={isFetching}>
            {!isFetching && <img src={sparkles} alt="" aria-hidden="true" />}
            {isFetching ? 'Summarizing…' : 'Summarize'}
          </button>
        </form>
        <p className="search_hint">Works with articles, essays, and blog posts.</p>

      </div>

      <div className="result_area" aria-live="polite">
        {isFetching && (
          <div className="status_card" role="status">
            <span className="loading_spinner" aria-hidden="true" />
            <span>
              <strong>Reading the article</strong>
              <small>Pulling out the main ideas…</small>
            </span>
          </div>
        )}

        {!isFetching && error && (
          <div className="error_card" role="alert">
            <span className="error_mark" aria-hidden="true">!</span>
            <span>
              <strong>We couldn’t summarize that article</strong>
              <small>{errorMessage}</small>
            </span>
          </div>
        )}

        {!isFetching && !error && summaryPoints.length > 0 && (
          <article className="result_card" ref={summaryRef}>
            <div className="result_header">
              <div className="result_title_block">
                <p className="result_kicker">Article summary</p>
                <h2>{article.title || 'Key takeaways'}</h2>
                <a href={article.url} target="_blank" rel="noreferrer" className="source_link">
                  <img src={globe} alt="" aria-hidden="true" />
                  {getHost(article.url)}
                </a>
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
            <ul className="summary_points">
              {summaryPoints.map((point, index) => (
                <li key={`${index}-${point}`}>
                  <span className="summary_bullet" aria-hidden="true" />
                  <p>{point}</p>
                </li>
              ))}
            </ul>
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
